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
  private toUrlSafeBase64(str: string): string {
    const bytes = new TextEncoder().encode(str);
    const binString = String.fromCodePoint(...bytes);
    return btoa(binString).replace(/[+/=]/g, (m) => ({ '+': '-', '/': '_', '=': '' }[m] || ''));
  }
  private async discoverRSSUrl(html: string, baseUrl: string): Promise<string | null> {
    const linkMatches = html.matchAll(/<link[^>]+(?:type=["']application\/(?:rss|atom)\+xml["']|rel=["']alternate["'])[^>]*>/gi);
    for (const match of linkMatches) {
      const tag = match[0];
      const hrefMatch = tag.match(/href=["']([^"']+)["']/i);
      const typeMatch = tag.match(/type=["']application\/(?:rss|atom)\+xml["']/i);
      if (hrefMatch && typeMatch) {
        let href = hrefMatch[1];
        if (href.startsWith('/')) {
          const u = new URL(baseUrl);
          href = u.origin + href;
        } else if (!href.startsWith('http')) {
          href = new URL(href, baseUrl).href;
        }
        return href;
      }
    }
    return null;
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
      if (!link || link.trim() === '') {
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
      const id = this.toUrlSafeBase64(normalizedLink + pubDate.slice(0, 10));
      items.push({
        id,
        title: title.replace(/&[a-z0-9]+;/gi, ' ').trim(),
        link: normalizedLink,
        pubDate,
        contentSnippet: snippet,
        sourceTitle: feedTitle.replace(/&[a-z0-9]+;/gi, ' ').trim()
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
          headers: { 'User-Agent': 'KindlyNews/1.2 (Kindle; E-Ink; Aggregator)' },
          signal: AbortSignal.timeout(6000)
        });
        let xml = await response.text();
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('text/html') || xml.trim().startsWith('<!DOCTYPE html>')) {
          const discoveredUrl = await this.discoverRSSUrl(xml, feed.url);
          if (discoveredUrl) {
            const retryRes = await fetch(discoveredUrl, { signal: AbortSignal.timeout(5000) });
            xml = await retryRes.text();
          }
        }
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
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'DNT': '1'
      },
      signal: AbortSignal.timeout(10000)
    });
    const html = await response.text();
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    let title = titleMatch ? titleMatch[1].replace(/<[^>]*>/g, '').trim() : 'Article';
    let pubDate = new Date().toISOString();
    // Remove heavy scripts/styles/nav/etc
    let body = html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
      .replace(/<nav[\s\S]*?<\/nav>/gi, '')
      .replace(/<footer[\s\S]*?<\/footer>/gi, '')
      .replace(/<header[\s\S]*?<\/header>/gi, '')
      .replace(/<aside[\s\S]*?<\/aside>/gi, '')
      .replace(/<svg[\s\S]*?<\/svg>/gi, '')
      .replace(/<form[\s\S]*?<\/form>/gi, '')
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
      .replace(/<video[\s\S]*?<\/video>/gi, '')
      .replace(/<canvas[\s\S]*?<\/canvas>/gi, '');
    const mainContent = body.match(/<article[^>]*>([\s\S]*?)<\/article>|<main[^>]*>([\s\S]*?)<\/main>|<div [^>]*class=["'][^"']*(?:content|article|post|entry-content)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    let extracted = mainContent ? (mainContent[1] || mainContent[2] || mainContent[3]) : body;
    // Sanitize and normalize HTML for E-Ink
    extracted = extracted
      // Strip all attributes from tags except <img> src
      .replace(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi, '<img src="$1">')
      .replace(/<([a-z0-9]+)[^>]*>/gi, (match, tag) => {
        if (tag === 'img') return match;
        // Keep only semantic tags
        if (['p', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'strong', 'em', 'b', 'i', 'br'].includes(tag.toLowerCase())) {
          return `<${tag.toLowerCase()}>`;
        }
        return '';
      })
      .replace(/<\/([a-z0-9]+)[^>]*>/gi, (match, tag) => {
        if (['p', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'strong', 'em', 'b', 'i'].includes(tag.toLowerCase())) {
          return `</${tag.toLowerCase()}>`;
        }
        return '';
      })
      // Strip links but keep text
      .replace(/<a>(.*?)<\/a>/gi, '$1')
      // Apply Kindle-specific image styling
      .replace(/<img src=["']([^"']+)["']>/gi, '<img src="$1" style="max-width:100%; height:auto; border:4px solid black; margin:1.5rem 0; display:block;">')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const contentSnippet = extracted.replace(/<[^>]*>/g, '').slice(0, 250).trim() + '...';
    return {
      id: this.toUrlSafeBase64(url),
      title: title.trim(),
      link: url,
      pubDate,
      contentSnippet,
      sourceTitle: new URL(url).hostname.replace(/^www\./,''),
      content: extracted || '<p>Reader was unable to extract meaningful content from this source.</p>'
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