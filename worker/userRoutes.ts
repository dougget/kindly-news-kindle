import { Hono } from "hono";
import { Env } from './core-utils';
import type { User, Feed, ApiResponse, AuthResponse, Article, ArticleDetail } from '@shared/types';
export function userRoutes(app: Hono<{ Bindings: Env }>) {
  const getStub = (c: any) => c.env.GlobalDurableObject.get(c.env.GlobalDurableObject.idFromName("global"));
  // SSR Article Route for extreme legacy Kindle compatibility
  app.get('/p/:username/:articleId', async (c) => {
    const username = c.req.param('username');
    const urlParam = c.req.query('url');
    if (!urlParam) return c.text('Missing URL', 400);
    const stub = getStub(c);
    const article = await stub.getArticleContent(urlParam, true); // Force legacyMode (absolute pt fonts)
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${article.title}</title>
    <style>
        body { 
            background-color: #FFFFFF; 
            color: #000000; 
            font-family: "Merriweather", "Georgia", serif; 
            margin: 0; 
            padding: 20pt; 
            line-height: 1.5;
        }
        .container { max-width: 500pt; margin: 0 auto; }
        header { border-bottom: 3pt solid #000; padding-bottom: 15pt; margin-bottom: 20pt; }
        h1 { font-size: 24pt; font-weight: 900; margin: 0 0 10pt 0; text-transform: uppercase; line-height: 1.1; }
        .meta { font-size: 10pt; font-weight: bold; text-transform: uppercase; opacity: 0.7; margin-bottom: 5pt; }
        .content { font-size: 14pt; }
        .content p { margin-bottom: 18pt; }
        .kindle-proxied-img { max-width: 100%; height: auto; border: 2pt solid #000; display: block; margin: 20pt auto; }
        .toolbar { 
            position: fixed; bottom: 0; left: 0; right: 0; 
            background: #FFF; border-top: 2pt solid #000; 
            display: flex; height: 44pt; 
        }
        .toolbar-btn { 
            flex: 1; display: flex; align-items: center; justify-content: center; 
            border-right: 1pt solid #000; text-decoration: none; color: #000; 
            font-weight: bold; font-size: 12pt; text-transform: uppercase;
        }
        @media print { .toolbar { display: none; } }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <div class="meta">${article.sourceTitle} / ${article.pubDate}</div>
            <h1>${article.title}</h1>
        </header>
        <div class="content">
            ${article.content}
        </div>
        <div style="height: 60pt;"></div>
        <footer style="text-align: center; padding: 20pt; border-top: 1pt solid #000; font-size: 10pt; font-weight: bold; text-transform: uppercase;">
            End of Transmission
        </footer>
    </div>
    <div class="toolbar">
        <a href="/${username}" class="toolbar-btn">Back</a>
        <a href="#" onclick="window.scrollTo(0, 0); return false;" class="toolbar-btn">Top</a>
        <a href="#" onclick="window.scrollBy(0, window.innerHeight * 0.8); return false;" class="toolbar-btn">Next</a>
    </div>
</body>
</html>`;
    return c.html(html, {
      headers: {
        'X-Compatibility-View': 'Legacy-Kindle',
        'Cache-Control': 'public, max-age=300'
      }
    });
  });
  app.post('/api/auth/register', async (c) => {
    const body = await c.req.json();
    const username = body.username;
    const email = body.email;
    const password = body.password;
    if (!username || !email || !password) return c.json({ success: false, error: 'Missing fields' }, 400);
    const stub = getStub(c);
    const success = await stub.registerUser({ username, email, passwordHash: password });
    if (!success) return c.json({ success: false, error: 'Username taken' }, 400);
    const token = await stub.createSession(username);
    return c.json({ success: true, data: { user: { username, email }, token } });
  });
  app.post('/api/auth/login', async (c) => {
    const body = await c.req.json();
    const username = body.username;
    const password = body.password;
    const stub = getStub(c);
    const user = await stub.getUser(username);
    if (!user || user.passwordHash !== password) {
      return c.json({ success: false, error: 'Invalid credentials' }, 401);
    }
    const token = await stub.createSession(username);
    return c.json({ success: true, data: { user: { username, email: user.email }, token } });
  });
  app.get('/api/feeds/:username', async (c) => {
    const username = c.req.param('username');
    const stub = getStub(c);
    const data = await stub.getFeeds(username);
    return c.json({ success: true, data: data });
  });
  app.get('/api/feeds/:username/articles', async (c) => {
    const username = c.req.param('username');
    const refresh = c.req.query('refresh') === 'true';
    const stub = getStub(c);
    const data = await stub.getAggregatedArticles(username, refresh);
    const simplified = data.map((a) => {
      let dateString;
      try {
        const date = new Date(a.pubDate);
        dateString = isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
      } catch (e) {
        dateString = new Date().toISOString();
      }
      return Object.assign({}, a, { pubDate: dateString.split('T')[0] });
    });
    return c.json({ success: true, data: simplified });
  });
  app.get('/api/articles/content', async (c) => {
    const url = c.req.query('url');
    if (!url) return c.json({ success: false, error: 'Missing URL' }, 400);
    const stub = getStub(c);
    const data = await stub.getArticleContent(url);
    return c.json({ success: true, data: data });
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
    const body = await c.req.json();
    const url = body.url;
    const title = body.title;
    const newFeed = { id: crypto.randomUUID(), url: url, title: title || url, addedAt: Date.now() };
    const data = await stub.addFeed(username, newFeed);
    return c.json({ success: true, data: data });
  });
  app.delete('/api/feeds/:username/:id', async (c) => {
    const params = c.req.param();
    const username = params.username;
    const id = params.id;
    const auth = c.req.header('Authorization');
    const stub = getStub(c);
    if (!auth) return c.json({ success: false, error: 'Unauthorized' }, 401);
    const sessionUser = await stub.getUsernameBySession(auth.replace('Bearer ', ''));
    if (sessionUser !== username) return c.json({ success: false, error: 'Forbidden' }, 403);
    const data = await stub.removeFeed(username, id);
    return c.json({ success: true, data: data });
  });
}