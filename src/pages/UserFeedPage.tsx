import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { KindleLayout } from '@/components/KindleLayout';
import { api } from '@/lib/api';
import type { Feed, Article } from '@shared/types';
import { toast } from 'sonner';
import { Plus, Trash2, LogOut, Newspaper, Settings, Check, Loader2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DiscoverFeeds } from '@/components/DiscoverFeeds';
import { useReadStatusStore } from '@/hooks/use-read-status';
export function UserFeedPage() {
  const { username } = useParams();
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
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
  const loadArticles = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.get<Article[]>(`/api/feeds/${username}/articles`);
      setArticles(data);
    } catch (err: any) {
      toast.error('Could not load news stream');
    } finally {
      setLoading(false);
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
    window.scrollBy({ 
      top: direction === 'down' ? scrollAmount : -scrollAmount, 
      behavior: 'auto' 
    });
  };

  const performAddFeed = async (url: string, title: string) => {
    try {
      setAddingFeed(true);
      const data = await api.post<Feed[]>(`/api/feeds/${username}`, {
        url: url,
        title: title || url
      });
      setFeeds(data);
      toast.success(`Added ${title || 'source'}`);
      await loadArticles();
    } catch (err: any) {
      toast.error(err.message || 'Failed to add source.');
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
      toast.success('Feed removed');
      loadArticles();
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
    <KindleLayout 
      onPageUp={() => handlePageScroll('up')}
      onPageDown={() => handlePageScroll('down')}
    >
      <div className="space-y-10">
        <div className="flex justify-between items-center border-b-4 border-black pb-4">
          <h2 className="text-2xl font-black uppercase tracking-tighter">{username}'s Portal</h2>
          {isOwner && (
            <button onClick={handleLogout} className="kindle-button !px-4 !py-2 !min-h-0 !text-xs">
              <LogOut size={14} className="mr-1" /> LOGOUT
            </button>
          )}
        </div>
        <Tabs defaultValue="news" className="space-y-10">
          <TabsList className="w-full h-auto bg-transparent border-b-4 border-black p-0 rounded-none flex">
            <TabsTrigger
              value="news"
              className="flex-1 kindle-button !min-h-[56px] data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-b-0 py-3 text-sm font-black"
            >
              <Newspaper size={18} className="mr-2" /> NEWS
            </TabsTrigger>
            {isOwner && (
              <TabsTrigger
                value="settings"
                className="flex-1 kindle-button !min-h-[56px] data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-b-0 py-3 text-sm font-black"
              >
                <Settings size={18} className="mr-2" /> SOURCES
              </TabsTrigger>
            )}
            <TabsTrigger
              value="discover"
              className="flex-1 kindle-button !min-h-[56px] data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-b-0 py-3 text-sm font-black"
            >
              DISCOVER
            </TabsTrigger>
          </TabsList>
          <TabsContent value="news" className="space-y-8">
            {loading ? (
              <div className="text-center py-24 flex flex-col items-center gap-4">
                <Loader2 size={40} className="animate-spin" />
                <p className="text-xl font-black uppercase tracking-widest">Compiling Newswire...</p>
              </div>
            ) : articles.length === 0 ? (
              <div className="text-center py-20 border-4 border-dashed border-black px-6 bg-white">
                <p className="text-xl font-black uppercase mb-2">Portal Empty</p>
                <p className="text-sm font-medium opacity-70">Subscribe to RSS feeds in the Sources tab to begin reading.</p>
              </div>
            ) : (
              <div className="grid gap-8">
                {articles.map((article) => {
                  const isRead = readArticleIds.includes(article.id);
                  return (
                    <Link
                      key={article.id}
                      to={`/${username}/article/${article.id}?url=${encodeURIComponent(article.link)}`}
                      className="kindle-card block hover:bg-black hover:text-white group relative transition-none border-4"
                    >
                      <div className="absolute top-4 right-4">
                        {isRead ? (
                          <div className="bg-black text-white p-1 border-2 border-white group-hover:bg-white group-hover:text-black">
                             <Check size={14} />
                          </div>
                        ) : (
                          <span className="text-[10px] font-black border-2 border-black px-2 py-0.5 bg-white text-black uppercase tracking-tighter group-hover:bg-white group-hover:text-black group-hover:border-white">
                            NEW
                          </span>
                        )}
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest opacity-60 group-hover:opacity-100">
                          <span className="truncate max-w-[200px] border-b border-black group-hover:border-white">{article.sourceTitle}</span>
                          <span>/</span>
                          <span>{new Date(article.pubDate).toLocaleDateString()}</span>
                        </div>
                        <h3 className="text-2xl font-black leading-[1.1] uppercase group-hover:underline pr-12 decoration-4">
                          {article.title}
                        </h3>
                        <p className="reading-text text-lg line-clamp-2 opacity-80 group-hover:opacity-100 mt-3 leading-relaxed">
                          {article.contentSnippet}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </TabsContent>
          <TabsContent value="settings" className="space-y-12">
            <section className="kindle-card space-y-6">
              <h3 className="text-xl font-black uppercase border-b-2 border-black pb-2">Add New Connection</h3>
              <form onSubmit={handleAddFeedForm} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest opacity-60">RSS or Homepage URL</label>
                  <input
                    className="kindle-input"
                    placeholder="https://example.com/feed"
                    value={newFeedUrl}
                    onChange={e => setNewFeedUrl(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest opacity-60">Custom Label (Optional)</label>
                  <input
                    className="kindle-input"
                    placeholder="My Favorite Blog"
                    value={newFeedTitle}
                    onChange={e => setNewFeedTitle(e.target.value)}
                  />
                </div>
                <button type="submit" className="kindle-button w-full" disabled={addingFeed}>
                  {addingFeed ? <Loader2 className="animate-spin mr-2" /> : <Plus size={20} className="mr-2" />}
                  {addingFeed ? 'CONNECTING...' : 'ADD TO PORTAL'}
                </button>
              </form>
            </section>
            <section className="space-y-6">
              <h3 className="text-xl font-black uppercase border-b-4 border-black pb-2">Current Subscriptions</h3>
              {feeds.length === 0 ? (
                <p className="text-center py-12 opacity-50 font-black text-lg uppercase border-2 border-dashed border-black">No Active Feeds</p>
              ) : (
                <div className="grid gap-4">
                  {feeds.map(feed => (
                    <div key={feed.id} className="kindle-card flex justify-between items-center p-6 bg-white">
                      <div className="truncate pr-6 flex-1">
                        <p className="text-lg font-black uppercase truncate">{feed.title}</p>
                        <p className="text-[10px] font-mono opacity-60 truncate mt-1">{feed.url}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteFeed(feed.id)}
                        className="kindle-button !p-4 !min-h-[48px] border-black hover:bg-black hover:text-white"
                        aria-label="Remove Source"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </TabsContent>
          <TabsContent value="discover" className="space-y-6">
            <DiscoverFeeds
              onAdd={performAddFeed}
              existingUrls={feeds.map(f => f.url)}
            />
          </TabsContent>
        </Tabs>
      </div>
    </KindleLayout>
  );
}