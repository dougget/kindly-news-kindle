import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { KindleLayout } from '@/components/KindleLayout';
import { api } from '@/lib/api';
import type { Feed, Article } from '@shared/types';
import { toast } from 'sonner';
import { Plus, Trash2, LogOut, Newspaper, Settings, ChevronRight } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
export function UserFeedPage() {
  const { username } = useParams();
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [newFeedUrl, setNewFeedUrl] = useState('');
  const [newFeedTitle, setNewFeedTitle] = useState('');
  const [isOwner, setIsOwner] = useState(false);
  const navigate = useNavigate();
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
  }, [username, loadFeeds, loadArticles]);
  const handleAddFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await api.post<Feed[]>(`/api/feeds/${username}`, {
        url: newFeedUrl,
        title: newFeedTitle || newFeedUrl
      });
      setFeeds(data);
      setNewFeedUrl('');
      setNewFeedTitle('');
      toast.success('Feed added. News stream will update soon.');
      loadArticles();
    } catch (err: any) {
      toast.error(err.message);
    }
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex justify-between items-center border-b-4 border-black pb-4 mb-8">
          <h2 className="text-3xl font-black uppercase tracking-tighter">{username}'S PORTAL</h2>
          {isOwner && (
            <button onClick={handleLogout} className="kindle-button !px-3 !py-1 !text-xs">
              <LogOut size={14} className="mr-1" /> LOGOUT
            </button>
          )}
        </div>
        <Tabs defaultValue="news" className="space-y-8">
          <TabsList className="w-full h-auto bg-transparent border-b-2 border-black p-0 rounded-none gap-4">
            <TabsTrigger 
              value="news" 
              className="flex-1 kindle-button data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-b-0"
            >
              <Newspaper size={18} className="mr-2" /> NEWS
            </TabsTrigger>
            {isOwner && (
              <TabsTrigger 
                value="settings" 
                className="flex-1 kindle-button data-[state=active]:bg-black data-[state=active]:text-white rounded-none border-b-0"
              >
                <Settings size={18} className="mr-2" /> SOURCES
              </TabsTrigger>
            )}
          </TabsList>
          <TabsContent value="news" className="space-y-6">
            {loading ? (
              <div className="text-center py-20">
                <p className="text-xl font-bold animate-pulse">AGGREGATING YOUR NEWSWIRE...</p>
              </div>
            ) : articles.length === 0 ? (
              <div className="text-center py-20 border-4 border-dashed border-black">
                <p className="text-xl font-bold uppercase">No articles found.</p>
                <p className="mt-2 font-medium">Add some RSS feeds in the Sources tab.</p>
              </div>
            ) : (
              <div className="grid gap-6">
                {articles.map((article) => (
                  <Link 
                    key={article.id} 
                    to={`/${username}/article/${article.id}?url=${encodeURIComponent(article.link)}`}
                    className="kindle-card block hover:bg-black hover:text-white group transition-colors"
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div className="space-y-2 flex-grow">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase opacity-70 group-hover:opacity-100">
                          <span>{article.sourceTitle}</span>
                          <span>•</span>
                          <span>{new Date(article.pubDate).toLocaleDateString()}</span>
                        </div>
                        <h3 className="text-2xl font-black leading-tight group-hover:underline">
                          {article.title}
                        </h3>
                        <p className="reading-text line-clamp-2 opacity-80 group-hover:opacity-100">
                          {article.contentSnippet}
                        </p>
                      </div>
                      <ChevronRight className="mt-1 flex-shrink-0" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>
          <TabsContent value="settings" className="space-y-12">
            <section className="kindle-card space-y-4">
              <h3 className="text-xl font-black uppercase">Add New Source</h3>
              <form onSubmit={handleAddFeed} className="space-y-4">
                <input 
                  className="kindle-input" 
                  placeholder="Feed URL (e.g. https://news.ycombinator.com/rss)" 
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
                  <Plus size={20} className="mr-2" /> ADD SOURCE
                </button>
              </form>
            </section>
            <section className="space-y-4">
              <h3 className="text-xl font-black uppercase border-b-2 border-black pb-2">Active Feeds</h3>
              {feeds.length === 0 ? (
                <p className="text-center py-8 opacity-60 font-bold uppercase">No sources yet.</p>
              ) : (
                <ul className="space-y-4">
                  {feeds.map(feed => (
                    <li key={feed.id} className="kindle-card flex justify-between items-center">
                      <div className="truncate pr-4">
                        <p className="text-lg font-bold">{feed.title}</p>
                        <p className="text-xs font-mono opacity-60 truncate">{feed.url}</p>
                      </div>
                      <button 
                        onClick={() => handleDeleteFeed(feed.id)}
                        className="kindle-button !p-2 border-red-600 hover:bg-red-600"
                        aria-label="Delete"
                      >
                        <Trash2 size={20} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </TabsContent>
        </Tabs>
      </div>
    </KindleLayout>
  );
}