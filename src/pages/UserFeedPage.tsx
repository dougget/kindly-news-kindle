import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { KindleLayout } from '@/components/KindleLayout';
import { api } from '@/lib/api';
import type { Feed } from '@shared/types';
import { toast } from 'sonner';
import { Plus, Trash2, LogOut } from 'lucide-react';
export function UserFeedPage() {
  const { username } = useParams();
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [loading, setLoading] = useState(true);
  const [newFeedUrl, setNewFeedUrl] = useState('');
  const [newFeedTitle, setNewFeedTitle] = useState('');
  const [isOwner, setIsOwner] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    const currentUser = localStorage.getItem('kindly_user');
    setIsOwner(currentUser === username);
    loadFeeds();
  }, [username]);
  const loadFeeds = async () => {
    try {
      const data = await api.get<Feed[]>(`/api/feeds/${username}`);
      setFeeds(data);
    } catch (err: any) {
      toast.error('Could not load feeds');
    } finally {
      setLoading(false);
    }
  };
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
      toast.success('Feed added');
    } catch (err: any) {
      toast.error(err.message);
    }
  };
  const handleDeleteFeed = async (id: string) => {
    try {
      const data = await api.delete<Feed[]>(`/api/feeds/${username}/${id}`);
      setFeeds(data);
      toast.success('Feed removed');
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
      <div className="space-y-12">
        <div className="flex justify-between items-center border-b-2 border-black pb-4">
          <h2 className="text-2xl font-black uppercase">{username}'S FEED</h2>
          {isOwner && (
            <button onClick={handleLogout} className="flex items-center gap-1 text-xs font-bold uppercase hover:bg-black hover:text-white px-2 py-1">
              <LogOut size={14} /> LOGOUT
            </button>
          )}
        </div>
        {isOwner && (
          <section className="kindle-card space-y-4">
            <h3 className="text-lg font-black uppercase">Add New Feed</h3>
            <form onSubmit={handleAddFeed} className="space-y-4">
              <input 
                className="kindle-input" 
                placeholder="Feed URL (RSS/Atom)" 
                value={newFeedUrl}
                onChange={e => setNewFeedUrl(e.target.value)}
                required
              />
              <input 
                className="kindle-input" 
                placeholder="Title (Optional)" 
                value={newFeedTitle}
                onChange={e => setNewFeedTitle(e.target.value)}
              />
              <button type="submit" className="kindle-button w-full">
                <Plus size={20} className="mr-2" /> ADD TO LIST
              </button>
            </form>
          </section>
        )}
        <section className="space-y-6">
          {loading ? (
            <p className="text-center font-bold animate-pulse">LOADING FEEDS...</p>
          ) : feeds.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-black">
              <p className="font-bold uppercase">No feeds found.</p>
            </div>
          ) : (
            <ul className="space-y-4">
              {feeds.map(feed => (
                <li key={feed.id} className="kindle-card flex justify-between items-center group">
                  <div className="flex-grow">
                    <a 
                      href={feed.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xl font-bold hover:underline underline-offset-4"
                    >
                      {feed.title}
                    </a>
                    <p className="text-xs font-medium truncate max-w-sm mt-1 opacity-60">
                      {feed.url}
                    </p>
                  </div>
                  {isOwner && (
                    <button 
                      onClick={() => handleDeleteFeed(feed.id)}
                      className="ml-4 p-2 hover:bg-black hover:text-white transition-colors"
                      aria-label="Delete"
                    >
                      <Trash2 size={20} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </KindleLayout>
  );
}