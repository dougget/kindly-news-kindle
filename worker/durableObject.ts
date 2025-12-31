import { DurableObject } from "cloudflare:workers";
import type { User, Feed, Article, CachedFeeds, ArticleDetail } from '@shared/types';
export class GlobalDurableObject extends DurableObject {
  private extractTag(xml: string, tag: string): string {
    const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
    return match ? match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : '';
  }
  private normalizeUrl(url: string): string {
    try {
      const u = new URL(url);
      return u.origin + u.pathname.replace(/\/$/, '') + u.search;
    } catch {
      return url.trim();
    }
  }
  // Safe base64 for Unicode and URL safety
  private toUrlSafeBase64(str: string): string {
    const bytes = new TextEncoder().encode(str);
    const binString = String.fromCodePoint(...bytes);
    return btoa(binString).replace(/[+/=]/g, (m) => ({ '+': '-', '/': '_', '=': '' }[m] || ''));
  }
  private parseRSS(xml: string, sourceUrl: string): Article[] {
    const items: Article[] = [];
    const itemMatches = xml.matchAll(/<(item|entry)[^>]*>([\s\S]*?)<\/(item|entry)>/gi);
    let feedTitle = '';
    try {
      const feedTitleMatch = xml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      feedTitle = feedTitleMatch ? feedTitleMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : new URL(sourceUrl).hostname;
    } catch {
      feedTitle = sourceUrl;
    }
    for (const match of itemMatches) {
      const content = match[2];
      const title = this.extractTag(content, 'title') || 'Untitled';
      let link = this.extractTag(content, 'link');
      if (!link) {
        const linkMatch = content.match(/<link[^>]+href=["']([^"']+)["']/i);
        link = linkMatch ? linkMatch[1] : '';
      }
      if (!link) continue;
      const normalizedLink = this.normalizeUrl(link);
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
        .slice(0, 250)
        .trim();
      const id = this.toUrlSafeBase64(normalizedLink);
      items.push({
        id,
        title: title.replace(/&[a-z0-9]+;/gi, ' ').trim(),
        link: normalizedLink,
        pubDate,
        contentSnippet: snippet,
        sourceTitle: feedTitle
      });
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
    const feeds = await this.ctx.storage.get(username === 'global' ? 'feeds:global' : `feeds:${username}`);
    return (feeds as Feed[]) || [];
  }
  async addFeed(username: string, feed: Feed): Promise<Feed[]> {
    const feeds = await this.getFeeds(username);
    if (feeds.some(f => this.normalizeUrl(f.url) === this.normalizeUrl(feed.url))) {
      return feeds;
    }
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
    if (cached && (now - cached.timestamp < 10 * 60 * 1000)) {
      return cached.articles;
    }
    const feeds = await this.getFeeds(username);
    if (feeds.length === 0) return [];
    const articlePromises = feeds.map(async (feed) => {
      try {
        const response = await fetch(feed.url, {
          headers: { 'User-Agent': 'KindlyNews/1.1 (Kindle; E-Ink; Aggregator)' },
          signal: AbortSignal.timeout(5000)
        });
        const xml = await response.text();
        return this.parseRSS(xml, feed.url);
      } catch (e) {
        console.error(`Feed Error [${feed.url}]:`, e);
        return [];
      }
    });
    const results = await Promise.all(articlePromises);
    const dedupedMap = new Map<string, Article>();
    results.flat().forEach(article => {
      if (!dedupedMap.has(article.id)) {
        dedupedMap.set(article.id, article);
      }
    });
    const flattened = Array.from(dedupedMap.values())
      .sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime())
      .slice(0, 150);
    await this.ctx.storage.put(cacheKey, {
      articles: flattened,
      timestamp: now
    });
    return flattened;
  }
  async getArticleContent(url: string): Promise<ArticleDetail> {
    const response = await fetch(url, {
      headers: { 
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Sec-Fetch-User': '?1',
        'Cache-Control': 'max-age=0'
      },
      signal: AbortSignal.timeout(10000)
    });
    const html = await response.text();
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    let title = titleMatch ? titleMatch[1].replace(/<[^>]*>/g, '').trim() : 'Article';
    let pubDate = new Date().toISOString();

    // Parse JSON-LD first
    let jsonLdContent = '';
    let jsonLdTitle = title;
    let jsonLdPubDate = pubDate;
    const jsonLdScripts = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
    if (jsonLdScripts) {
      for (const script of jsonLdScripts) {
        try {
          const jsonMatch = script.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
          if (jsonMatch) {
            const jsonData = JSON.parse(jsonMatch[1]);
            const articles = Array.isArray(jsonData) ? jsonData : [jsonData];
            for (const art of articles) {
              if (art['@type'] && (art['@type'] === 'NewsArticle' || art['@type'] === 'Article')) {
                jsonLdTitle = art.headline || title;
                jsonLdPubDate = art.datePublished || art.dateModified || pubDate;
                jsonLdContent = (art.articleBody || '').replace(/\n\s*\n/g, '\n\n').trim();
                if (jsonLdContent) break;
              }
            }
            if (jsonLdContent) break;
          }
        } catch (e) {
          // Skip invalid JSON-LD
        }
      }
    }
    
    let body = html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
      .replace(/<nav[\s\S]*?<\/nav>/gi, '')
      .replace(/<footer[\s\S]*?<\/footer>/gi, '')
      .replace(/<header[\s\S]*?<\/header>/gi, '')
      .replace(/<aside[\s\S]*?<\/aside>/gi, '')
      .replace(/<svg[\s\S]*?<\/svg>/gi, '')
      .replace(/<form[\s\S]*?<\/form>/gi, '')
      .replace(/<div[^>]*class=["'][^"']*(?:paywall|ab-|ad-|sponsor|promo|meter|popup|overlay)[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, '')
      .replace(/<meter\b[^<]*(?:(?!<\/meter>)<[^<]*)*<\/meter>/gi, '');
      
    const mainContent = body.match(/<article[^>]*>([\s\S]*?)<\/article>|<main[^>]*>([\s\S]*?)<\/main>|<div [^>]*class=["'][^"']*(?:content|article|post|entry-content)[^"']*["'][^>]*>([\s\S]*?)<\/div>|<div[^>]*id=["'](?:story|article-body|body-content|content-body|post-body|entry-body)["'][^>]*>([\s\S]*?)<\/div>|<div[^>]*data-testid=["'][^"']*(?:article|story|body)[^"']*["'][^>]*>([\s\S]*?)<\/div>|<section[^>]*class=["'][^"']*(?:article|story|body)[^"']*["'][^>]*>([\s\S]*?)<\/section>/i);
    let extracted = jsonLdContent || (mainContent ? (mainContent[1] || mainContent[2] || mainContent[3] || mainContent[4] || mainContent[5] || mainContent[6]) : body);
    
    if (!jsonLdContent) {
      const metaDateMatch = body.match(/<meta[^>]*name=["'](?:datePublished|pubdate|article:published_time)["'][^>]*content=["']([^"']+)["']/i);
      if(metaDateMatch) pubDate = metaDateMatch[1];

      extracted = extracted
        .replace(/class=["'][^"']*["']/gi, '')
        .replace(/style=["'][^"']*["']/gi, '')
        .replace(/id=["'][^"']*["']/gi, '')
        .replace(/onclick=["'][^"']*["']/gi, '')
        .replace(/<a [^>]*>(.*?)<\/a>/gi, '$1')
        .replace(/<iframe[\s\S]*?<\/iframe>/gi, '');
    }
    
    extracted = extracted
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    
    // Kindle compatibility: ensure clean paragraph structure
    if (!jsonLdContent) {
      extracted = extracted.replace(/<br[^>]*>/gi, '\n').replace(/<\/p><p[^>]*>/gi, '\n\n');
    }
    
    // Error detection for blocked content
    const lowerExtracted = extracted.toLowerCase();
    if (lowerExtracted.includes('enable javascript') || lowerExtracted.includes('adblock') ||
        lowerExtracted.includes('ad blocker') || extracted.length < 500) {
      return {
        id: this.toUrlSafeBase64(this.normalizeUrl(url)),
        title: (jsonLdTitle || title).trim(),
        link: url,
        pubDate: jsonLdPubDate,
        contentSnippet: '',
        sourceTitle: new URL(url).hostname.replace(/^www\./,''),
        content: 'Content unavailable: site restrictions (JS/adblock/paywall). Try another article.'
      };
    }
    
    const contentSnippet = extracted.slice(0, 250).trim() + (extracted.length > 250 ? '...' : '');
    
    return {
      id: this.toUrlSafeBase64(this.normalizeUrl(url)),
      title: (jsonLdTitle || title).trim(),
      link: url,
      pubDate: jsonLdPubDate,
      contentSnippet,
      sourceTitle: new URL(url).hostname.replace(/^www\./,''),
      content: extracted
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