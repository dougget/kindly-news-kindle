import { DurableObject } from "cloudflare:workers";
import type { User, Feed } from '@shared/types';
export class GlobalDurableObject extends DurableObject {
  // User Storage: "user:{username}"
  // Feed Storage: "feeds:{username}" -> Feed[]
  // Session Storage: "session:{token}" -> username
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
    return updated;
  }
  async removeFeed(username: string, feedId: string): Promise<Feed[]> {
    const feeds = await this.getFeeds(username);
    const updated = feeds.filter(f => f.id !== feedId);
    await this.ctx.storage.put(`feeds:${username}`, updated);
    return updated;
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