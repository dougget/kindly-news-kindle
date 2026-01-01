import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { KindleLayout } from '@/components/KindleLayout';
import { api } from '@/lib/api';
import type { Feed, Article } from '@shared/types';
import { toast } from 'sonner';
import { Plus, Trash2, LogOut, Newspaper, Settings, Check, Loader2, RefreshCw } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DiscoverFeeds } from '@/components/DiscoverFeeds';
import { useReadStatusStore } from '@/hooks/use-read-status';
import { formatKindleDate } from '@/lib/utils';
export function UserFeedPage() {
  const { username } = useParams();
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [addingFeed, setAddingFeed] = useState(false);
  const [newFeedUrl, setNewFeedUrl] = useState('');
  const [newFeedTitle, setNewFeedTitle] = useState('');
  const [isOwner, setIsOwner] = useState(false);
  const navigate = useNavigate();
  const readArticleIds = useReadStatusStore(s => s.readArticleIds);
  const loadFeeds = useCallback(async () => {
    try {
      const data = await api.get<Feed[]>(`/api/feeds/${username}`);
      setFeeds(data);
    } catch (err: any) {
      toast.error('Could not load feeds');
    }
  }, [username]);
  const loadArticles = useCallback(async (force = false) => {
    try {
      if (force) setRefreshing(true);
      else setLoading(true);
      const endpoint = `/api/feeds/${username}/articles${force ? '?refresh=true' : ''}`;
      const data = await api.get<Article[]>(endpoint);
      setArticles(data);
    } catch (err: any) {
      toast.error('News stream update failed');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [username]);
  useEffect(() => {
    const currentUser = localStorage.getItem('kindly_user');
    setIsOwner(currentUser === username);
    loadFeeds();
    loadArticles();
    window.scrollTo(0, 0);
  }, [username, loadFeeds, loadArticles]);
  const handlePageScroll = (direction: 'up' | 'down') => {
    const scrollAmount = window.innerHeight * 0.8;
    window.scrollBy({ top: direction === 'down' ? scrollAmount : -scrollAmount, behavior: 'auto' });
  };
  const handleRefresh = () => {
    if (refreshing) return;
    loadArticles(true);
    toast.success('Syncing Portal...');
  };
  const performAddFeed = async (url: string, title: string) => {
    try {
      setAddingFeed(true);
      const data = await api.post<Feed[]>(`/api/feeds/${username}`, {
        url: url,
        title: title || url
      });
      setFeeds(data);
      toast.success(`Connected: ${title || url}`);
      await loadArticles(true);
    } catch (err: any) {
      toast.error(err.message || 'Connection failed.');
    } finally {
      setAddingFeed(false);
    }
  };
  const handleAddFeedForm = async (e: React.FormEvent) => {
    e.preventDefault();
    await performAddFeed(newFeedUrl, newFeedTitle);
    setNewFeedUrl('');
    setNewFeedTitle('');
  };
  const handleDeleteFeed = async (id: string) => {
    try {
      const data = await api.delete<Feed[]>(`/api/feeds/${username}/${id}`);
      setFeeds(data);
      toast.success('Source Removed');
      loadArticles(true);
    } catch (err: any) {
      toast.error(err.message);
    }
  };
  const handleLogout = () => {
    localStorage.removeItem('kindly_token');
    localStorage.removeItem('kindly_user');
    navigate('/');
  };
  return (
    <KindleLayout onPageUp={() => handlePageScroll('up')} onPageDown={() => handlePageScroll('down')}>
      <div className="space-y-8">
        <div className="flex justify-between items-end border-b-8 border-black pb-6">
          <div className="space-y-1">
            <h2 className="text-3xl font-black uppercase tracking-tighter">@{username}</h2>
            <p className="text-[10px] font-bold uppercase tracking-widest opacity-50">Authenticated Portal</p>
          </div>
          {isOwner && (
            <button onClick={handleLogout} className="kindle-button !px-6 !py-2 !min-h-0 !text-xs !bg-white !text-black transition-none active:bg-black active:text-white">
              <LogOut size={14} className="mr-2" /> EXIT
            </button>
          )}
        </div>
        <Tabs defaultValue="news" className="space-y-8">
          <TabsList className="w-full h-auto bg-transparent border-b-4 border-black p-0 rounded-none flex">
            <TabsTrigger value="news" className="flex-1 kindle-button !min-h-[64px] data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-b-0 py-4 text-sm font-black uppercase transition-none">
              <Newspaper size={18} className="mr-2" /> NEWS
            </TabsTrigger>
            {isOwner && (
              <TabsTrigger value="settings" className="flex-1 kindle-button !min-h-[64px] data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-b-0 py-4 text-sm font-black uppercase transition-none">
                <Settings size={18} className="mr-2" /> SOURCES
              </TabsTrigger>
            )}
            <TabsTrigger value="discover" className="flex-1 kindle-button !min-h-[64px] data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-b-0 py-4 text-sm font-black uppercase transition-none">
              DISCOVER
            </TabsTrigger>
          </TabsList>
          <TabsContent value="news" className="space-y-8 focus:outline-none">
            <div className="flex justify-between items-center px-1">
              <p className="text-[11px] font-black uppercase tracking-[0.2em] opacity-60">Latest Transmissions</p>
              <button
                onClick={handleRefresh}
                className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] hover:bg-black hover:text-white px-2 py-1 transition-none"
                disabled={refreshing}
              >
                <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} /> {refreshing ? "SYNCING..." : "REFRESH"}
              </button>
            </div>
            {loading ? (
              <div className="text-center py-32 flex flex-col items-center gap-6">
                <Loader2 size={48} className="animate-spin" />
                <p className="text-2xl font-black uppercase tracking-[0.2em]">Compiling...</p>
              </div>
            ) : articles.length === 0 ? (
              <div className="text-center py-24 border-4 border-dashed border-black px-8 bg-white space-y-4">
                <p className="text-2xl font-black uppercase">Newswire Empty</p>
                <p className="reading-text text-lg opacity-80">You haven't added any RSS sources yet. Use the "Sources" or "Discover" tab to populate your portal.</p>
              </div>
            ) : (
              <div className="grid gap-10">
                {articles.map((article) => {
                  const isRead = readArticleIds.includes(article.id);
                  return (
                    <Link
                      key={article.id}
                      to={`/${username}/article/${article.id}?url=${encodeURIComponent(article.link)}`}
                      className="kindle-card block border-4 transition-none active:bg-black active:text-white group relative"
                    >
                      <div className="absolute top-6 right-6">
                        {isRead ? (
                          <div className="bg-black text-white p-1 border-2 border-white group-active:border-black group-active:bg-white group-active:text-black">
                             <Check size={16} />
                          </div>
                        ) : (
                          <span className="text-[10px] font-black border-2 border-black px-3 py-1 bg-white text-black uppercase group-active:bg-white group-active:text-black">
                            NEW
                          </span>
                        )}
                      </div>
                      <div className="space-y-4">
                        <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest opacity-70 group-active:opacity-100">
                          <span className="border-b-2 border-black group-active:border-white truncate max-w-[150px]">{article.sourceTitle}</span>
                          <span className="opacity-40">/</span>
                          <span>{formatKindleDate(article.pubDate)}</span>
                        </div>
                        <h3 className="text-3xl font-black leading-tight uppercase group-active:underline decoration-4 pr-12">
                          {article.title}
                        </h3>
                        <p className="reading-text text-xl line-clamp-2 opacity-80 group-active:opacity-100 leading-relaxed">
                          {article.contentSnippet}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </TabsContent>
          <TabsContent value="settings" className="space-y-12 focus:outline-none">
            <section className="kindle-card space-y-8 border-4 bg-white">
              <h3 className="text-2xl font-black uppercase border-b-4 border-black pb-4">New Connection</h3>
              <form onSubmit={handleAddFeedForm} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase tracking-widest opacity-60">RSS Endpoint or URL</label>
                  <input className="kindle-input !text-xl !py-5" placeholder="https://domain.com/feed" value={newFeedUrl} onChange={e => setNewFeedUrl(e.target.value)} required />
                </div>
                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase tracking-widest opacity-60">Source Label</label>
                  <input className="kindle-input !text-xl !py-5" placeholder="Custom Name (Optional)" value={newFeedTitle} onChange={e => setNewFeedTitle(e.target.value)} />
                </div>
                <button type="submit" className="kindle-button w-full !py-6 !text-xl transition-none" disabled={addingFeed}>
                  {addingFeed ? <Loader2 className="animate-spin mr-3" /> : <Plus size={24} className="mr-3" />}
                  {addingFeed ? 'CONNECTING...' : 'ADD CONNECTION'}
                </button>
              </form>
            </section>
            <section className="space-y-8">
              <h3 className="text-2xl font-black uppercase border-b-8 border-black pb-4">Subscriptions</h3>
              {feeds.length === 0 ? (
                <p className="text-center py-20 opacity-60 font-black text-2xl uppercase border-4 border-dashed border-black">No Active Sources</p>
              ) : (
                <div className="grid gap-6">
                  {feeds.map(feed => (
                    <div key={feed.id} className="kindle-card flex justify-between items-center p-8 bg-white border-4">
                      <div className="truncate pr-8 flex-1">
                        <p className="text-2xl font-black uppercase truncate break-all">{feed.title}</p>
                        <p className="text-[12px] font-mono opacity-60 truncate mt-2 break-all">{feed.url}</p>
                      </div>
                      <button onClick={() => handleDeleteFeed(feed.id)} className="kindle-button !p-5 !min-h-[64px] border-4 transition-none active:bg-black active:text-white" aria-label="Remove">
                        <Trash2 size={24} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </TabsContent>
          <TabsContent value="discover" className="space-y-8 focus:outline-none">
            <DiscoverFeeds onAdd={performAddFeed} existingUrls={feeds.map(f => f.url)} />
          </TabsContent>
        </Tabs>
      </div>
    </KindleLayout>
  );
}