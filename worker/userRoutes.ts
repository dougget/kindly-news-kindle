import { Hono } from "hono";
import { Env } from './core-utils';
import type { User, Feed, ApiResponse, AuthResponse, Article, ArticleDetail } from '@shared/types';
export function userRoutes(app: Hono<{ Bindings: Env }>) {
  const getStub = (c: any) => c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
  app.post('/api/auth/register', async (c) => {
    const { username, email, password } = await c.req.json();
    if (!username || !email || !password) return c.json({ success: false, error: 'Missing fields' }, 400);
    const stub = getStub(c);
    const success = await stub.registerUser({ username, email, passwordHash: password });
    if (!success) return c.json({ success: false, error: 'Username taken' }, 400);
    const token = await stub.createSession(username);
    return c.json({ success: true, data: { user: { username, email }, token } satisfies AuthResponse });
  });
  app.post('/api/auth/login', async (c) => {
    const { username, password } = await c.req.json();
    const stub = getStub(c);
    const user = await stub.getUser(username) as User | undefined;
    if (!user || user.passwordHash !== password) {
      return c.json({ success: false, error: 'Invalid credentials' }, 401);
    }
    const token = await stub.createSession(username);
    return c.json({ success: true, data: { user: { username, email: user.email }, token } satisfies AuthResponse });
  });
  app.get('/api/feeds/:username', async (c) => {
    const username = c.req.param('username');
    const stub = getStub(c);
    const data = await stub.getFeeds(username);
    return c.json({ success: true, data } satisfies ApiResponse<Feed[]>);
  });
  app.get('/api/feeds/:username/articles', async (c) => {
    const username = c.req.param('username');
    const refresh = c.req.query('refresh') === 'true';
    const stub = getStub(c);
    const data = await stub.getAggregatedArticles(username, refresh);
    // Simplify dates for Kindle compatibility with explicit mapping type
    const simplified = data.map((a: Article) => {
      let dateString: string;
      try {
        const date = new Date(a.pubDate);
        dateString = isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
      } catch {
        dateString = new Date().toISOString();
      }
      return {
        ...a,
        pubDate: dateString.split('T')[0]
      };
    });
    return c.json({ success: true, data: simplified } satisfies ApiResponse<Article[]>);
  });
  app.get('/api/articles/content', async (c) => {
    const url = c.req.query('url');
    if (!url) return c.json({ success: false, error: 'Missing URL' }, 400);
    const stub = getStub(c);
    const data = await stub.getArticleContent(url);
    return c.json({ success: true, data } satisfies ApiResponse<ArticleDetail>);
  });
  app.get('/api/proxy/image', async (c) => {
    const url = c.req.query('url');
    if (!url) return c.text('Missing URL', 400);
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'KindlyNews/2.0 ImageProxy' }
      });
      if (!response.ok) return c.text('Failed to fetch image', 502);
      const blob = await response.blob();
      const headers = new Headers();
      headers.set('Content-Type', response.headers.get('Content-Type') || 'image/jpeg');
      headers.set('Cache-Control', 'public, max-age=86400');
      headers.set('Access-Control-Allow-Origin', '*');
      return new Response(blob, { headers });
    } catch (e) {
      return c.text('Proxy error', 500);
    }
  });
  app.post('/api/feeds/:username', async (c) => {
    const username = c.req.param('username');
    const auth = c.req.header('Authorization');
    const stub = getStub(c);
    if (!auth) return c.json({ success: false, error: 'Unauthorized' }, 401);
    const sessionUser = await stub.getUsernameBySession(auth.replace('Bearer ', ''));
    if (sessionUser !== username) return c.json({ success: false, error: 'Forbidden' }, 403);
    const { url, title } = await c.req.json();
    const newFeed: Feed = { id: crypto.randomUUID(), url, title, addedAt: Date.now() };
    const data = await stub.addFeed(username, newFeed);
    return c.json({ success: true, data } satisfies ApiResponse<Feed[]>);
  });
  app.delete('/api/feeds/:username/:id', async (c) => {
    const { username, id } = c.req.param();
    const auth = c.req.header('Authorization');
    const stub = getStub(c);
    if (!auth) return c.json({ success: false, error: 'Unauthorized' }, 401);
    const sessionUser = await stub.getUsernameBySession(auth.replace('Bearer ', ''));
    if (sessionUser !== username) return c.json({ success: false, error: 'Forbidden' }, 403);
    const data = await stub.removeFeed(username, id);
    return c.json({ success: true, data } satisfies ApiResponse<Feed[]>);
  });
}