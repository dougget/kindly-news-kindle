import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { KindleLayout } from '@/components/KindleLayout';
import { toast } from 'sonner';
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Mock recovery flow for Phase 1
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
      toast.info('Recovery instructions simulated.');
    }, 1000);
  };
  return (
    <KindleLayout showBack>
      <div className="space-y-8 max-w-2xl mx-auto">
        <h2 className="text-3xl font-black uppercase tracking-tighter underline decoration-4 underline-offset-8">
          ACCOUNT RECOVERY
        </h2>
        <div className="kindle-card space-y-6">
          {!submitted ? (
            <>
              <p className="reading-text text-lg opacity-80">
                Enter your registered email address to receive a recovery link.
              </p>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest opacity-60">Email Address</label>
                  <input
                    type="email"
                    className="kindle-input"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                  />
                </div>
                <button
                  type="submit"
                  className="kindle-button w-full"
                  disabled={loading}
                >
                  {loading ? 'WAITING...' : 'SEND RECOVERY LINK'}
                </button>
              </form>
            </>
          ) : (
            <div className="space-y-6 py-4 text-center">
              <div className="border-4 border-black p-4 inline-block">
                <p className="text-xl font-black uppercase">LINK SENT</p>
              </div>
              <p className="reading-text text-lg opacity-80">
                Check your inbox for instructions to reset your password.
              </p>
              <button
                onClick={() => navigate('/')}
                className="kindle-button w-full"
              >
                RETURN TO LOGIN
              </button>
            </div>
          )}
        </div>
        <div className="text-center pt-4">
          <Link to="/" className="text-xs font-bold uppercase tracking-tighter underline underline-offset-4 hover:bg-black hover:text-white p-1">
            Back to Login
          </Link>
        </div>
      </div>
    </KindleLayout>
  );
}