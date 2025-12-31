import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
interface KindleLayoutProps {
  children: React.ReactNode;
  showBack?: boolean;
}
export function KindleLayout({ children, showBack }: KindleLayoutProps) {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-white text-black font-sans flex flex-col items-center">
      <header className="w-full max-w-2xl border-b-4 border-black py-8 px-4 flex justify-between items-end">
        <div>
          <Link to="/" className="text-4xl font-black tracking-tighter hover:bg-black hover:text-white px-1">
            KINDLY NEWS
          </Link>
          <p className="text-sm font-bold mt-1">THE E-INK AGGREGATOR</p>
        </div>
        {showBack && (
          <button 
            onClick={() => navigate(-1)}
            className="kindle-button !px-3 !py-1 flex items-center gap-1 mb-1"
          >
            <ArrowLeft size={16} /> <span className="text-xs">BACK</span>
          </button>
        )}
      </header>
      <main className="w-full max-w-7xl flex-grow">
        {children}
      </main>
      <footer className="w-full max-w-2xl border-t-2 border-black py-8 px-4 text-center mt-12">
        <p className="text-xs font-bold uppercase tracking-widest">
          Optimized for paper-like reading. No distractions.
        </p>
      </footer>
    </div>
  );
}