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
      toast.success('Account created!');
      navigate(`/${username}`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <KindleLayout>
      <div className="space-y-8">
        <h2 className="text-3xl font-black underline decoration-4 underline-offset-8">JOIN THE NETWORK</h2>
        <form onSubmit={handleRegister} className="kindle-card space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-bold uppercase">Choose Username</label>
            <input 
              type="text" 
              className="kindle-input" 
              value={username} 
              onChange={e => setUsername(e.target.value)}
              placeholder="e.g. reader123"
              required 
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold uppercase">Email Address</label>
            <input 
              type="email" 
              className="kindle-input" 
              value={email} 
              onChange={e => setEmail(e.target.value)}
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
            {loading ? 'CREATING...' : 'CREATE DASHBOARD'}
          </button>
        </form>
        <div className="text-center">
          <Link to="/" className="text-sm font-bold uppercase hover:bg-black hover:text-white p-1">
            Back to Login
          </Link>
        </div>
      </div>
    </KindleLayout>
  );
}