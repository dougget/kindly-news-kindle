import { DurableObject } from "cloudflare:workers";
import type { User, Feed, Article, CachedFeeds, ArticleDetail } from '@shared/types';
export class GlobalDurableObject extends DurableObject {
  private extractTag(xml: string, tag: string): string {
    const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
    return match ? match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : '';
  }
  private parseRSS(xml: string, sourceUrl: string): Article[] {
    const items: Article[] = [];
    const itemMatches = xml.matchAll(/<(item|entry)[^>]*>([\s\S]*?)<\/(item|entry)>/gi);
    const feedTitleMatch = xml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const feedTitle = feedTitleMatch ? feedTitleMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : new URL(sourceUrl).hostname;
    for (const match of itemMatches) {
      const content = match[2];
      const title = this.extractTag(content, 'title') || 'Untitled';
      let link = this.extractTag(content, 'link');
      // Handle Atom <link href="..."/>
      if (!link) {
        const linkMatch = content.match(/<link[^>]+href=["']([^"']+)["']/i);
        link = linkMatch ? linkMatch[1] : '';
      }
      const pubDate = this.extractTag(content, 'pubDate') || 
                      this.extractTag(content, 'published') || 
                      this.extractTag(content, 'updated') || 
                      new Date().toISOString();
      const description = this.extractTag(content, 'description') || 
                          this.extractTag(content, 'summary') || 
                          this.extractTag(content, 'content');
      const snippet = description
        .replace(/<[^>]*>/g, '')
        .replace(/&[a-z0-9]+;/gi, ' ')
        .slice(0, 200)
        .trim();
      if (link) {
        items.push({
          id: btoa(link),
          title,
          link,
          pubDate,
          contentSnippet: snippet,
          sourceTitle: feedTitle
        });
      }
    }
    return items;
  }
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
        const response = await fetch(feed.url, {
          headers: { 'User-Agent': 'KindlyNews/1.0 Kindle-Reader' }
        });
        const xml = await response.text();
        return this.parseRSS(xml, feed.url);
      } catch (e) {
        console.error(`Failed to fetch feed ${feed.url}:`, e);
        return [];
      }
    });
    const results = await Promise.all(articlePromises);
    const flattened = Array.from(
      results.flat()
        .reduce((map, article) => {
          if (!map.has(article.id)) map.set(article.id, article);
          return map;
        }, new Map())
    )
    .map(([, article]) => article)
    .sort((a, b) =>
      new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime()
    )
    .slice(0, 100);
    await this.ctx.storage.put(cacheKey, {
      articles: flattened,
      timestamp: now
    });
    return flattened;
  }
  async getArticleContent(url: string): Promise<ArticleDetail> {
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36' }
    });
    const html = await response.text();
    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    const title = titleMatch ? titleMatch[1] : 'Article';
    let body = html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
      .replace(/<nav[\s\S]*?<\/nav>/gi, '')
      .replace(/<footer[\s\S]*?<\/footer>/gi, '')
      .replace(/<header[\s\S]*?<\/header>/gi, '')
      .replace(/<aside[\s\S]*?<\/aside>/gi, '');
    const mainContent = body.match(/<article[^>]*>([\s\S]*?)<\/article>|<main[^>]*>([\s\S]*?)<\/main>|<div [^>]*class=["'][^"']*(content|article|post)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    let extracted = mainContent ? (mainContent[1] || mainContent[2] || mainContent[4]) : body;
    // Remove remaining attributes and noise for Kindle
    extracted = extracted
      .replace(/class=["'][^"']*["']/gi, '')
      .replace(/style=["'][^"']*["']/gi, '')
      .replace(/id=["'][^"']*["']/gi, '');
    return {
      id: btoa(url),
      title: title.trim(),
      link: url,
      pubDate: new Date().toISOString(),
      contentSnippet: '',
      sourceTitle: new URL(url).hostname,
      content: extracted.trim()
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