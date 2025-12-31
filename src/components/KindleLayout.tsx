import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
interface KindleLayoutProps {
  children: React.ReactNode;
  showBack?: boolean;
  hideHeader?: boolean;
  hideFooter?: boolean;
}
export function KindleLayout({ children, showBack, hideHeader = false, hideFooter = false }: KindleLayoutProps) {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white overflow-visible">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {!hideHeader && (
          <header className="max-w-2xl mx-auto border-b-4 border-black py-8 md:py-10 lg:py-12 flex justify-between items-end">
            <div>
              <Link to="/" className="text-3xl font-black tracking-tighter hover:bg-black hover:text-white px-1">
                KINDLY NEWS
              </Link>
              <p className="text-[10px] font-bold mt-1 tracking-[0.2em] uppercase opacity-70">The E-Ink Aggregator</p>
            </div>
            {showBack && (
              <button
                onClick={() => navigate(-1)}
                className="kindle-button !px-3 !py-1 flex items-center gap-1 mb-1 !text-xs"
              >
                <ArrowLeft size={14} /> BACK
              </button>
            )}
          </header>
        )}
        <main className={`max-w-2xl mx-auto overflow-visible ${hideHeader ? 'py-4' : 'py-8 md:py-10 lg:py-12'}`}>
          {children}
        </main>
        {!hideFooter && (
          <footer className="max-w-2xl mx-auto border-t-2 border-black py-8 md:py-10 lg:py-12 text-center mt-12 mb-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] opacity-60">
              Optimized for paper-like reading.
            </p>
          </footer>
        )}
      </div>
    </div>
  );
}