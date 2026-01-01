import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { KindleLayout } from '@/components/KindleLayout';
import { api } from '@/lib/api';
import { toast } from 'sonner';
export function HomePage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    var token = localStorage.getItem('kindly_token');
    var user = localStorage.getItem('kindly_user');
    if (token && user) {
      navigate('/' + user, { replace: true });
    }
  }, [navigate]);
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.post<any>('/api/auth/login', { username: username, password: password });
      localStorage.setItem('kindly_token', data.token);
      localStorage.setItem('kindly_user', username);
      navigate('/' + username);
    } catch (err: any) {
      toast.error(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };
  return (
    <KindleLayout hideToolbar>
      <div className="space-y-16 md:space-y-24">
        <section className="space-y-4">
          <h2 className="text-4xl font-black leading-[1.0] uppercase tracking-tighter">Your Personal Newswire.</h2>
          <p className="text-xl font-medium reading-text opacity-90 leading-relaxed border-l-4 border-black pl-4 py-2">
            Simple, high-contrast, and fast. Built specifically for reading on experimental browsers and E-Ink displays.
          </p>
        </section>
        <section className="kindle-card space-y-6">
          <h3 className="text-xl font-black border-b-2 border-black pb-2 uppercase tracking-tight">Sign In</h3>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest opacity-60">Username</label>
              <input
                type="text"
                className="kindle-input"
                name="username"
                value={username}
                onChange={function(e){ setUsername(e.target.value); }}
                required
                autoComplete="username"
                placeholder="READER NAME"
              />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-60">Password</label>
                <Link to="/forgot-password" style={{fontSize: '10px'}} className="font-bold uppercase underline hover:bg-black hover:text-white px-1">
                  Forgot?
                </Link>
              </div>
              <input
                type="password"
                className="kindle-input"
                name="password"
                value={password}
                onChange={function(e){ setPassword(e.target.value); }}
                required
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </div>
            <button
              type="submit"
              className="kindle-button w-full mt-2"
              disabled={loading}
            >
              {loading ? 'WAITING...' : 'LOGIN TO PORTAL'}
            </button>
          </form>
          <div className="text-center pt-2 border-t border-black/10">
            <Link to="/register" style={{fontSize: '12px'}} className="font-bold uppercase tracking-tighter underline underline-offset-4 hover:bg-black hover:text-white p-1">
              Claim a unique username
            </Link>
          </div>
        </section>
      </div>
    </KindleLayout>
  );
}