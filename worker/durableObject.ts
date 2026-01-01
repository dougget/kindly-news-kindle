import { DurableObject } from "cloudflare:workers";
import type { User, Feed, Article, CachedFeeds, ArticleDetail } from '@shared/types';
export class GlobalDurableObject extends DurableObject {
  private extractTag(xml: string, tag: string): string {
    const regex = new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)<\\/' + tag + '>', 'i');
    const match = xml.match(regex);
    if (!match) return '';
    let content = match[1];
    content = content.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
    return content.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").trim();
  }
  private normalizeUrl(url: string): string {
    try {
      const u = new URL(url);
      return u.origin + u.pathname.replace(/\/$/, '') + u.search;
    } catch (e) {
      return url.trim();
    }
  }
  private toUrlSafeBase64(str: string): string {
    const bytes = new TextEncoder().encode(str);
    const binString = String.fromCodePoint.apply(null, Array.from(bytes));
    return btoa(binString).replace(/[+/=]/g, function(m) {
      return ({ '+': '-', '/': '_', '=': '' }[m] || '');
    });
  }
  private async discoverRSSUrl(html: string, baseUrl: string): Promise<string | null> {
    const regex = /<link[^>]+(?:type=["']application\/(?:rss|atom)\+xml["']|rel=["']alternate["'])[^>]*>/gi;
    let match;
    while ((match = regex.exec(html)) !== null) {
      const tag = match[0];
      const hrefMatch = tag.match(/href=["']([^"']+)["']/i);
      const typeMatch = tag.match(/type=["']application\/(?:rss|atom)\+xml["']/i);
      if (hrefMatch && typeMatch) {
        let href = hrefMatch[1];
        if (href.indexOf('/') === 0) {
          const u = new URL(baseUrl);
          href = u.origin + href;
        } else if (href.indexOf('http') !== 0) {
          href = new URL(href, baseUrl).href;
        }
        return href;
      }
    }
    return null;
  }
  private parseRSS(xml: string, sourceUrl: string): Article[] {
    const items: Article[] = [];
    const itemRegex = /<(item|entry)[^>]*>([\s\S]*?)<\/(item|entry)>/gi;
    let feedTitle = '';
    try {
      const feedTitleMatch = xml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      feedTitle = feedTitleMatch ? feedTitleMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : new URL(sourceUrl).hostname;
    } catch (e) {
      feedTitle = sourceUrl;
    }
    let match;
    while ((match = itemRegex.exec(xml)) !== null) {
      const content = match[2];
      const title = this.extractTag(content, 'title') || 'Untitled';
      let link = '';
      const rssLink = this.extractTag(content, 'link');
      if (rssLink && rssLink.trim() !== '') {
        link = rssLink;
      } else {
        const atomLinkMatch = content.match(/<link[^>]+(?:rel=["']alternate["'])?[^>]*href=["']([^"']+)["']/i) ||
                             content.match(/<link[^>]+href=["']([^"']+)["']/i);
        link = atomLinkMatch ? atomLinkMatch[1] : '';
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
        id: id,
        title: title.replace(/&[a-z0-9]+;/gi, ' ').trim(),
        link: normalizedLink,
        pubDate: pubDate,
        contentSnippet: snippet,
        sourceTitle: feedTitle.replace(/&[a-z0-9]+;/gi, ' ').trim()
      });
    }
    return items;
  }
  private scoreContent(html: string): number {
    let score = 0;
    const plainText = html.replace(/<[^>]*>/g, '');
    score += plainText.length / 50;
    const pMatches = html.match(/<p/g);
    const pCount = pMatches ? pMatches.length : 0;
    score += pCount * 20;
    const commaMatches = plainText.match(/,/g);
    const commaCount = commaMatches ? commaMatches.length : 0;
    score += commaCount * 5;
    return score;
  }
  async registerUser(userData: any): Promise<boolean> {
    const key = 'user:' + userData.username;
    const existing = await this.ctx.storage.get(key);
    if (existing) return false;
    const user = Object.assign({}, userData, { createdAt: Date.now() });
    await this.ctx.storage.put(key, user);
    return true;
  }
  async getUser(username: string): Promise<User | undefined> {
    return await this.ctx.storage.get('user:' + username);
  }
  async getFeeds(username: string): Promise<Feed[]> {
    const key = (username === 'global' ? 'feeds:global' : 'feeds:' + username);
    const feeds = await this.ctx.storage.get(key);
    return (feeds as Feed[]) || [];
  }
  async addFeed(username: string, feed: Feed): Promise<Feed[]> {
    const feeds = await this.getFeeds(username);
    const norm = this.normalizeUrl(feed.url);
    if (feeds.some(function(f) { return this.normalizeUrl(f.url) === norm; }.bind(this))) {
      return feeds;
    }
    const updated = feeds.concat([feed]);
    await this.ctx.storage.put('feeds:' + username, updated);
    await this.ctx.storage.delete('cache:' + username);
    return updated;
  }
  async removeFeed(username: string, feedId: string): Promise<Feed[]> {
    const feeds = await this.getFeeds(username);
    const updated = feeds.filter(function(f) { return f.id !== feedId; });
    await this.ctx.storage.put('feeds:' + username, updated);
    await this.ctx.storage.delete('cache:' + username);
    return updated;
  }
  async getAggregatedArticles(username: string, forceRefresh: boolean = false): Promise<Article[]> {
    const cacheKey = 'cache:' + username;
    if (!forceRefresh) {
      const cached = await this.ctx.storage.get<CachedFeeds>(cacheKey);
      const now = Date.now();
      if (cached && (now - cached.timestamp < 15 * 60 * 1000)) {
        return cached.articles;
      }
    }
    const feeds = await this.getFeeds(username);
    if (feeds.length === 0) return [];
    const self = this;
    const articlePromises = feeds.map(async function(feed) {
      try {
        const response = await fetch(feed.url, {
          headers: { 'User-Agent': 'KindlyNews/2.0 (Kindle; E-Ink; Aggregator)' },
        });
        let xml = await response.text();
        const contentType = response.headers.get('content-type') || '';
        if (contentType.indexOf('text/html') !== -1 || xml.trim().indexOf('<!DOCTYPE html>') === 0) {
          const discoveredUrl = await self.discoverRSSUrl(xml, feed.url);
          if (discoveredUrl) {
            const retryRes = await fetch(discoveredUrl);
            xml = await retryRes.text();
          }
        }
        return self.parseRSS(xml, feed.url);
      } catch (e) {
        return [];
      }
    });
    const results = await Promise.all(articlePromises);
    const dedupedMap = new Map<string, Article>();
    results.forEach(function(articleList) {
      articleList.forEach(function(article) {
        if (!dedupedMap.has(article.id)) {
          dedupedMap.set(article.id, article);
        }
      });
    });
    const flattened = Array.from(dedupedMap.values())
      .sort(function(a, b) { return new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime(); })
      .slice(0, 150);
    const cacheData: CachedFeeds = {
      articles: flattened,
      timestamp: Date.now()
    };
    await this.ctx.storage.put(cacheKey, cacheData);
    return flattened;
  }
  async getArticleContent(url: string, legacyMode: boolean = false): Promise<ArticleDetail> {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        }
      });
      const html = await response.text();
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      let title = titleMatch ? titleMatch[1].replace(/<[^>]*>/g, '').trim() : 'Article';
      let body = html
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
        .replace(/<nav[\s\S]*?<\/nav>/gi, '')
        .replace(/<footer[\s\S]*?<\/footer>/gi, '')
        .replace(/<header[\s\S]*?<\/header>/gi, '')
        .replace(/<aside[\s\S]*?<\/aside>/gi, '');
      const containerRegex = /<(div|section|article|main)[^>]*>([\s\S]*?)<\/\1>/gi;
      let bestContent = '';
      let maxScore = -1;
      let match;
      while ((match = containerRegex.exec(body)) !== null) {
        const content = match[2];
        const score = this.scoreContent(content);
        if (score > maxScore) {
          maxScore = score;
          bestContent = content;
        }
      }
      let extracted = bestContent || body;
      const pt_p = legacyMode ? 'style="font-size:14pt; margin-bottom:12pt;"' : '';
      const pt_img = legacyMode ? 'style="border:2pt solid black; max-width:100%; height:auto;"' : 'class="kindle-proxied-img"';
      extracted = extracted
        .replace(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi, function(match, src) {
          const proxyUrl = '/api/proxy/image?url=' + encodeURIComponent(src);
          return '<img src="' + proxyUrl + '" ' + pt_img + '>';
        })
        .replace(/<([a-z0-9]+)[^>]*>/gi, function(match, tag) {
          const t = tag.toLowerCase();
          if (t === 'img') return match;
          if (['p', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'strong', 'em', 'b', 'i', 'br'].indexOf(t) !== -1) {
            return '<' + t + (t === 'p' ? ' ' + pt_p : '') + '>';
          }
          return '';
        })
        .replace(/<\/([a-z0-9]+)[^>]*>/gi, function(match, tag) {
          const t = tag.toLowerCase();
          if (['p', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'strong', 'em', 'b', 'i'].indexOf(t) !== -1) {
            return '</' + t + '>';
          }
          return '';
        })
        .replace(/<a>(.*?)<\/a>/gi, '$1')
        .replace(/\s+/g, ' ')
        .trim();
      return {
        id: this.toUrlSafeBase64(url),
        title: title.trim(),
        link: url,
        pubDate: new Date().toISOString(),
        contentSnippet: extracted.replace(/<[^>]*>/g, '').slice(0, 250).trim(),
        sourceTitle: new URL(url).hostname.replace(/^www\./,''),
        content: '<div class="kindle-article-body">' + (extracted || '<p>Unable to extract readable content.</p>') + '</div>'
      };
    } catch (e) {
      return {
        id: this.toUrlSafeBase64(url),
        title: 'Content Extraction Failed',
        link: url,
        pubDate: new Date().toISOString(),
        contentSnippet: 'Extraction error.',
        sourceTitle: 'Error',
        content: '<div class="kindle-article-body"><p>Content could not be extracted from the source URL.</p></div>'
      };
    }
  }
  async createSession(username: string): Promise<string> {
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    let token = '';
    for (let i = 0; i < array.length; i++) {
      token += array[i].toString(16).padStart(2, '0');
    }
    await this.ctx.storage.put('session:' + token, username);
    return token;
  }
  async getUsernameBySession(token: string): Promise<string | undefined> {
    return await this.ctx.storage.get('session:' + token);
  }
}