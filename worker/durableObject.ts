import { DurableObject } from "cloudflare:workers";
import type { User, Feed, Article, CachedFeeds, ArticleDetail } from '@shared/types';
import Parser from 'rss-parser';
export class GlobalDurableObject extends DurableObject {
  private parser = new Parser();
  async registerUser(userData: Omit<User, 'createdAt'>): Promise<boolean> {
    const key = `user:${userData.username}`;
    const existing = await this.ctx.storage.get(key);
    if (existing) return false;
    const user: User = { ...userData, createdAt: Date.now() };
    await this.ctx.storage.put(key, user);
    return true;
  }
  async getUser(username: string): Promise<User | undefined> {
    return await this.ctx.storage.get(`user:${username}`);
  }
  async getFeeds(username: string): Promise<Feed[]> {
    const feeds = await this.ctx.storage.get(`feeds:${username}`);
    return (feeds as Feed[]) || [];
  }
  async addFeed(username: string, feed: Feed): Promise<Feed[]> {
    const feeds = await this.getFeeds(username);
    const updated = [...feeds, feed];
    await this.ctx.storage.put(`feeds:${username}`, updated);
    await this.ctx.storage.delete(`cache:${username}`);
    return updated;
  }
  async removeFeed(username: string, feedId: string): Promise<Feed[]> {
    const feeds = await this.getFeeds(username);
    const updated = feeds.filter(f => f.id !== feedId);
    await this.ctx.storage.put(`feeds:${username}`, updated);
    await this.ctx.storage.delete(`cache:${username}`);
    return updated;
  }
  async getAggregatedArticles(username: string): Promise<Article[]> {
    const cacheKey = `cache:${username}`;
    const cached = await this.ctx.storage.get<CachedFeeds>(cacheKey);
    const now = Date.now();
    if (cached && (now - cached.timestamp < 15 * 60 * 1000)) {
      return cached.articles;
    }
    const feeds = await this.getFeeds(username);
    if (feeds.length === 0) return [];
    const articlePromises = feeds.map(async (feed) => {
      try {
        const response = await fetch(feed.url);
        const xml = await response.text();
        const parsed = await this.parser.parseString(xml);
        return parsed.items.map(item => ({
          id: btoa(item.link || crypto.randomUUID()),
          title: item.title || 'Untitled',
          link: item.link || '',
          pubDate: item.pubDate || item.isoDate || new Date().toISOString(),
          contentSnippet: item.contentSnippet?.slice(0, 200) || '',
          sourceTitle: parsed.title || feed.title,
          heroImage: (item as any).enclosure?.url || undefined
        } as Article));
      } catch (e) {
        console.error(`Failed to fetch feed ${feed.url}:`, e);
        return [];
      }
    });
    const results = await Promise.all(articlePromises);
    const flattened = results.flat().sort((a, b) => 
      new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime()
    );
    await this.ctx.storage.put(cacheKey, {
      articles: flattened,
      timestamp: now
    });
    return flattened;
  }
  async getArticleContent(url: string): Promise<ArticleDetail> {
    const response = await fetch(url);
    const html = await response.text();
    // Very basic reader mode extraction using regex for speed/Kindle compatibility
    // In a real app, use a proper library, but here we prioritize DO performance
    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1] : 'Article';
    // Attempt to grab the main body (naive approach for demo)
    let content = html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
      .match(/<article[^>]*>([\s\S]*?)<\/article>|<main[^>]*>([\s\S]*?)<\/main>|<div class="[^"]*content[^"]*"[^>]*>([\s\S]*?)<\/div>|<body>([\s\S]*?)<\/body>/i);
    let body = content ? (content[1] || content[2] || content[3] || content[4]) : html;
    // Clean up HTML tags but keep structure
    body = body.replace(/<nav[\s\S]*?<\/nav>/gi, '')
               .replace(/<footer[\s\S]*?<\/footer>/gi, '')
               .replace(/<header[\s\S]*?<\/header>/gi, '');
    return {
      id: btoa(url),
      title,
      link: url,
      pubDate: new Date().toISOString(),
      contentSnippet: '',
      sourceTitle: new URL(url).hostname,
      content: body
    };
  }
  async createSession(username: string): Promise<string> {
    const token = crypto.randomUUID();
    await this.ctx.storage.put(`session:${token}`, username);
    return token;
  }
  async getUsernameBySession(token: string): Promise<string | undefined> {
    return await this.ctx.storage.get(`session:${token}`);
  }
}