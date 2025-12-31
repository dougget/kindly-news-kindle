import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { KindleLayout } from '@/components/KindleLayout';
import { api } from '@/lib/api';
import { toast } from 'sonner';
export function RegisterPage() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.post<any>('/api/auth/register', { username, email, password });
      localStorage.setItem('kindly_token', data.token);
      localStorage.setItem('kindly_user', username);
      toast.success('Access Granted');
      navigate(`/${username}`);
    } catch (err: any) {
      toast.error(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };
  return (
    <KindleLayout showBack>
      <div className="space-y-12 max-w-2xl mx-auto py-4">
        <header className="space-y-4">
          <h2 className="text-4xl font-black uppercase tracking-tighter underline decoration-4 underline-offset-[12px]">
            CLAIM YOUR PORTAL
          </h2>
          <p className="reading-text text-xl font-medium opacity-80 leading-relaxed pt-4">
            Join the distraction-free network. Pick a unique username to host your personalized high-contrast dashboard.
          </p>
        </header>
        <form onSubmit={handleRegister} className="kindle-card space-y-8 border-4">
          <div className="space-y-3">
            <label className="text-xs font-black uppercase tracking-widest opacity-70">Choose Public Username</label>
            <input
              type="text"
              className="kindle-input !py-4 !text-xl"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="e.g. wanderer"
              required
              minLength={3}
            />
            <p className="text-[10px] font-bold uppercase opacity-50">This will be your URL: kindlynews.app/username</p>
          </div>
          <div className="space-y-3">
            <label className="text-xs font-black uppercase tracking-widest opacity-70">Email Address</label>
            <input
              type="email"
              className="kindle-input !py-4 !text-xl"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="reader@example.com"
              required
            />
          </div>
          <div className="space-y-3">
            <label className="text-xs font-black uppercase tracking-widest opacity-70">Security Password</label>
            <input
              type="password"
              className="kindle-input !py-4 !text-xl"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
            />
          </div>
          <button
            type="submit"
            className="kindle-button w-full !py-6 !text-xl font-black"
            disabled={loading}
          >
            {loading ? 'INITIALIZING...' : 'CREATE MY PORTAL'}
          </button>
        </form>
        <div className="text-center pt-8">
          <Link to="/" className="text-sm font-black uppercase underline underline-offset-8 hover:bg-black hover:text-white px-2 py-1">
            Already have a portal? Sign in
          </Link>
        </div>
      </div>
    </KindleLayout>
  );
}