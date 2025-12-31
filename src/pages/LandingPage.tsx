import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { KindleLayout } from '@/components/KindleLayout';
import { api } from '@/lib/api';
import { toast } from 'sonner';
export function LandingPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.post<any>('/api/auth/login', { username, password });
      localStorage.setItem('kindly_token', data.token);
      localStorage.setItem('kindly_user', username);
      navigate(`/${username}`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <KindleLayout>
      <div className="space-y-12">
        <section className="space-y-4">
          <h2 className="text-3xl font-black leading-none">YOUR PERSONAL NEWSWIRE.</h2>
          <p className="text-xl font-medium reading-text">
            Simple, high-contrast, and fast. Built specifically for reading on experimental browsers and E-Ink displays.
          </p>
        </section>
        <section className="kindle-card space-y-6">
          <h3 className="text-xl font-black border-b-2 border-black pb-2">SIGN IN</h3>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-bold uppercase">Username</label>
              <input 
                type="text" 
                className="kindle-input" 
                value={username} 
                onChange={e => setUsername(e.target.value)}
                required 
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold uppercase">Password</label>
              <input 
                type="password" 
                className="kindle-input" 
                value={password} 
                onChange={e => setPassword(e.target.value)}
                required 
              />
            </div>
            <button 
              type="submit" 
              className="kindle-button w-full" 
              disabled={loading}
            >
              {loading ? 'WAITING...' : 'LOGIN'}
            </button>
          </form>
          <div className="text-center">
            <Link to="/register" className="text-sm font-bold underline underline-offset-4 hover:bg-black hover:text-white p-1">
              OR CLAIM A USERNAME
            </Link>
          </div>
        </section>
      </div>
    </KindleLayout>
  );
}