import React, { useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { KindleToolbar } from './KindleToolbar';
import { useIsNightMode, useZoomLevel, useIsFlashing, useTriggerFlash } from '@/hooks/use-reader-store';
import { cn } from '@/lib/utils';
interface KindleLayoutProps {
  children: React.ReactNode;
  showBack?: boolean;
  hideHeader?: boolean;
  hideFooter?: boolean;
  hideToolbar?: boolean;
  onPageUp?: () => void;
  onPageDown?: () => void;
  showZoom?: boolean;
}
export function KindleLayout({
  children,
  showBack,
  hideHeader = false,
  hideFooter = false,
  hideToolbar = false,
  onPageUp,
  onPageDown,
  showZoom = false
}: KindleLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isNightMode = useIsNightMode();
  const zoomLevel = useZoomLevel();
  const isFlashing = useIsFlashing();
  const triggerFlash = useTriggerFlash();
  useEffect(() => {
    if (isNightMode) {
      document.body.classList.add('kindle-night-mode');
    } else {
      document.body.classList.remove('kindle-night-mode');
    }
  }, [isNightMode]);
  useEffect(() => {
    document.documentElement.style.setProperty('--reader-font-size', `${zoomLevel}rem`);
  }, [zoomLevel]);
  // Trigger anti-ghosting flash on every route change
  useEffect(() => {
    triggerFlash();
  }, [location.pathname, triggerFlash]);
  return (
    <div className={cn(
      "min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white no-scrollbar",
      isFlashing && "kindle-flash"
    )}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {!hideHeader && (
          <header className="max-w-2xl mx-auto border-b-4 border-black py-8 flex justify-between items-end">
            <div>
              <Link to="/" className="text-3xl font-black tracking-tighter hover:bg-black hover:text-white px-1">
                KINDLY NEWS
              </Link>
              <p className="text-[10px] font-bold mt-1 tracking-[0.2em] uppercase opacity-70">Anti-Ghosting Enabled</p>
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
        <main className={cn(
          "max-w-2xl mx-auto",
          hideHeader ? 'py-4' : 'py-8',
          !hideToolbar ? 'pb-32' : ''
        )}>
          {children}
        </main>
        {!hideFooter && (
          <footer className="max-w-2xl mx-auto border-t-2 border-black py-12 text-center mt-12 mb-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] opacity-60">
              Kindle Extreme Mode v2.0
            </p>
          </footer>
        )}
      </div>
      {!hideToolbar && (
        <KindleToolbar
          onBack={showBack ? () => navigate(-1) : undefined}
          onPageUp={onPageUp}
          onPageDown={onPageDown}
          showZoom={showZoom}
        />
      )}
    </div>
  );
}