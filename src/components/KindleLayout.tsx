import React from 'react';
import { Link } from 'react-router-dom';
interface KindleLayoutProps {
  children: React.ReactNode;
}
export function KindleLayout({ children }: KindleLayoutProps) {
  return (
    <div className="min-h-screen bg-white text-black font-sans flex flex-col items-center">
      <header className="w-full max-w-2xl border-b-4 border-black py-8 px-4 flex justify-between items-end">
        <div>
          <Link to="/" className="text-4xl font-black tracking-tighter hover:bg-black hover:text-white px-1">
            KINDLY NEWS
          </Link>
          <p className="text-sm font-bold mt-1">THE E-INK AGGREGATOR</p>
        </div>
      </header>
      <main className="w-full max-w-2xl flex-grow px-4 py-8 md:py-12">
        {children}
      </main>
      <footer className="w-full max-w-2xl border-t-2 border-black py-8 px-4 text-center">
        <p className="text-xs font-bold uppercase tracking-widest">
          Optimized for paper-like reading. No distractions.
        </p>
      </footer>
    </div>
  );
}