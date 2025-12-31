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
    // Simulating recovery flow for high-contrast Kindle view
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
      toast.info('Recovery sequence simulated.');
    }, 1200);
  };
  return (
    <KindleLayout showBack>
      <div className="space-y-12 max-w-2xl mx-auto py-6">
        <h2 className="text-4xl font-black uppercase tracking-tighter border-b-8 border-black pb-4">
          LOST ACCESS
        </h2>
        <div className="kindle-card space-y-8 border-4 bg-white">
          {!submitted ? (
            <>
              <p className="reading-text text-xl font-medium opacity-90 leading-relaxed">
                Provide your registered email address. We will send a digital key to restore your portal access.
              </p>
              <form onSubmit={handleSubmit} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-xs font-black uppercase tracking-widest opacity-60">Verified Email</label>
                  <input
                    type="email"
                    className="kindle-input !py-5 !text-xl"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    placeholder="you@domain.com"
                  />
                </div>
                <button
                  type="submit"
                  className="kindle-button w-full !py-6 !text-xl font-black"
                  disabled={loading}
                >
                  {loading ? 'PROCESSING...' : 'REQUEST RESTORE LINK'}
                </button>
              </form>
            </>
          ) : (
            <div className="space-y-10 py-8 text-center">
              <div className="border-8 border-black p-8 inline-block bg-white">
                <p className="text-3xl font-black uppercase tracking-widest">TRANSMITTED</p>
              </div>
              <div className="reading-text text-xl font-medium opacity-90 space-y-4">
                <p>An access token has been sent to your inbox.</p>
                <p className="text-sm font-black uppercase border-t-2 border-black pt-4">Check spam if it does not arrive within 5 minutes.</p>
              </div>
              <button
                onClick={() => navigate('/')}
                className="kindle-button w-full !py-6 !text-xl font-black"
              >
                RETURN TO LOG-IN
              </button>
            </div>
          )}
        </div>
        <div className="text-center pt-8">
          <Link to="/" className="text-sm font-black uppercase underline underline-offset-8 hover:bg-black hover:text-white px-2 py-1">
            Abort and go back
          </Link>
        </div>
      </div>
    </KindleLayout>
  );
}