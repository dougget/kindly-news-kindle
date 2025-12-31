import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { KindleLayout } from '@/components/KindleLayout';
import { api } from '@/lib/api';
import type { Feed, Article } from '@shared/types';
import { toast } from 'sonner';
import { Plus, Trash2, LogOut, Newspaper, Settings, ChevronRight, Check } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DiscoverFeeds } from '@/components/DiscoverFeeds';
import { useReadStatusStore } from '@/hooks/use-read-status';
export function UserFeedPage() {
  const { username } = useParams();
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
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
  const performAddFeed = async (url: string, title: string) => {
    try {
      setLoading(true);
      const data = await api.post<Feed[]>(`/api/feeds/${username}`, {
        url: url,
        title: title || url
      });
      setFeeds(data);
      toast.success(`Added ${title || 'source'}`);
      await loadArticles();
    } catch (err: any) {
      toast.error(err.message || 'Failed to add source. Ensure it is a valid RSS URL.');
      setLoading(false);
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
    <KindleLayout>
      <div className="max-w-2xl mx-auto px-4 py-4 space-y-8">
        <div className="flex justify-between items-center border-b-4 border-black pb-4">
          <h2 className="text-2xl font-black uppercase tracking-tighter">{username}'s Portal</h2>
          {isOwner && (
            <button onClick={handleLogout} className="kindle-button !px-3 !py-1 !text-xs">
              <LogOut size={14} className="mr-1" /> LOGOUT
            </button>
          )}
        </div>
        <Tabs defaultValue="news" className="space-y-8">
          <TabsList className="w-full h-auto bg-transparent border-b-2 border-black p-0 rounded-none gap-2">
            <TabsTrigger
              value="news"
              className="flex-1 kindle-button data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-b-0 py-2"
            >
              <Newspaper size={16} className="mr-2" /> NEWS
            </TabsTrigger>
            {isOwner && (
              <TabsTrigger
                value="settings"
                className="flex-1 kindle-button data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-b-0 py-2"
              >
                <Settings size={16} className="mr-2" /> SOURCES
              </TabsTrigger>
            )}
            <TabsTrigger
              value="discover"
              className="flex-1 kindle-button data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-b-0 py-2"
            >
              DISCOVER
            </TabsTrigger>
          </TabsList>
          <TabsContent value="news" className="space-y-6">
            {loading ? (
              <div className="text-center py-20">
                <p className="text-lg font-bold animate-pulse">AGGREGATING NEWSWIRE...</p>
              </div>
            ) : articles.length === 0 ? (
              <div className="text-center py-16 border-4 border-dashed border-black px-4">
                <p className="text-lg font-bold uppercase">No articles found.</p>
                <p className="mt-2 text-sm">Add RSS feeds in the Sources tab to begin.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {articles.map((article) => {
                  const isRead = readArticleIds.includes(article.id);
                  return (
                    <Link
                      key={article.id}
                      to={`/${username}/article/${article.id}?url=${encodeURIComponent(article.link)}`}
                      className="kindle-card block hover:bg-black hover:text-white group relative"
                    >
                      <div className="absolute top-4 right-4">
                        {isRead ? (
                          <Check size={18} className="text-black group-hover:text-white" />
                        ) : (
                          <span className="text-[10px] font-black border-2 border-black px-2 py-0.5 bg-white text-black uppercase tracking-tighter">
                            UNREAD
                          </span>
                        )}
                      </div>
                      <div className="flex justify-between items-start gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-[10px] font-bold uppercase opacity-70 group-hover:opacity-100">
                            <span className="truncate max-w-[150px]">{article.sourceTitle}</span>
                            <span>•</span>
                            <span>{new Date(article.pubDate).toLocaleDateString()}</span>
                          </div>
                          <h3 className="text-xl font-black leading-tight group-hover:underline pr-12">
                            {article.title}
                          </h3>
                          <p className="reading-text text-sm line-clamp-2 opacity-80 group-hover:opacity-100 mt-2">
                            {article.contentSnippet}
                          </p>
                        </div>
                        <ChevronRight className="mt-1 flex-shrink-0" size={20} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </TabsContent>
          <TabsContent value="settings" className="space-y-10">
            <section className="kindle-card space-y-4">
              <h3 className="text-lg font-black uppercase">Add New Source</h3>
              <form onSubmit={handleAddFeedForm} className="space-y-4">
                <input
                  className="kindle-input"
                  placeholder="Feed URL (RSS/Atom)"
                  value={newFeedUrl}
                  onChange={e => setNewFeedUrl(e.target.value)}
                  required
                />
                <input
                  className="kindle-input"
                  placeholder="Source Name (Optional)"
                  value={newFeedTitle}
                  onChange={e => setNewFeedTitle(e.target.value)}
                />
                <button type="submit" className="kindle-button w-full">
                  <Plus size={18} className="mr-2" /> ADD SOURCE
                </button>
              </form>
            </section>
            <section className="space-y-4">
              <h3 className="text-lg font-black uppercase border-b-2 border-black pb-1">Active Feeds</h3>
              {feeds.length === 0 ? (
                <p className="text-center py-8 opacity-60 font-bold text-sm uppercase">No sources yet.</p>
              ) : (
                <ul className="space-y-4">
                  {feeds.map(feed => (
                    <li key={feed.id} className="kindle-card flex justify-between items-center p-4">
                      <div className="truncate pr-4 flex-1">
                        <p className="text-md font-bold truncate">{feed.title}</p>
                        <p className="text-[10px] font-mono opacity-60 truncate">{feed.url}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteFeed(feed.id)}
                        className="kindle-button !p-2 !min-h-0 border-black hover:bg-black hover:text-white"
                        aria-label="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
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