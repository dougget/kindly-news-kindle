import React from 'react';
import {
  ArrowLeft,
  Moon,
  Sun,
  Plus,
  Minus,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import {
  useIsNightMode,
  useToggleNightMode,
  useIncrementZoom,
  useDecrementZoom
} from '@/hooks/use-reader-store';
import { cn } from '@/lib/utils';
interface KindleToolbarProps {
  onBack?: () => void;
  onPageUp?: () => void;
  onPageDown?: () => void;
  showZoom?: boolean;
}
export function KindleToolbar({
  onBack,
  onPageUp,
  onPageDown,
  showZoom = true
}: KindleToolbarProps) {
  const isNightMode = useIsNightMode();
  const toggleNightMode = useToggleNightMode();
  const incrementZoom = useIncrementZoom();
  const decrementZoom = useDecrementZoom();
  const handlePageScroll = (direction: 'up' | 'down') => {
    if (direction === 'up' && onPageUp) {
      onPageUp();
    } else if (direction === 'down' && onPageDown) {
      onPageDown();
    } else {
      const scrollAmount = window.innerHeight * 0.85;
      window.scrollBy({
        top: direction === 'down' ? scrollAmount : -scrollAmount,
        behavior: 'auto'
      });
    }
  };
  return (
    <nav className="KindleToolbar fixed inset-x-0 bottom-0 bg-white border-t-8 border-black z-[999] flex h-24 pb-[env(safe-area-inset-bottom,0px)] overflow-visible select-none box-border shadow-[0_-10px_40px_rgba(0,0,0,0.1)]">
      {/* Equal 1/6 width grid for Kindle touch zones */}
      {/* Back Button */}
      <button
        onClick={onBack}
        disabled={!onBack}
        className={cn(
          "flex-1 flex items-center justify-center border-r-2 border-black transition-none active:bg-black active:text-white will-change-transform",
          !onBack && "opacity-10 grayscale pointer-events-none"
        )}
        aria-label="Back"
      >
        <ArrowLeft size={28} strokeWidth={3} />
      </button>
      {/* Night Mode Toggle */}
      <button
        onClick={toggleNightMode}
        className="flex-1 flex items-center justify-center border-r-2 border-black transition-none active:bg-black active:text-white will-change-transform"
        aria-label="Toggle Night Mode"
      >
        {isNightMode ? <Sun size={28} strokeWidth={3} /> : <Moon size={28} strokeWidth={3} />}
      </button>
      {/* Zoom Out */}
      <button
        onClick={decrementZoom}
        disabled={!showZoom}
        className={cn(
          "flex-1 flex items-center justify-center border-r-2 border-black transition-none active:bg-black active:text-white will-change-transform",
          !showZoom && "opacity-10 grayscale pointer-events-none"
        )}
        aria-label="Zoom Out"
      >
        <Minus size={28} strokeWidth={3} />
      </button>
      {/* Zoom In */}
      <button
        onClick={incrementZoom}
        disabled={!showZoom}
        className={cn(
          "flex-1 flex items-center justify-center border-r-2 border-black transition-none active:bg-black active:text-white will-change-transform",
          !showZoom && "opacity-10 grayscale pointer-events-none"
        )}
        aria-label="Zoom In"
      >
        <Plus size={28} strokeWidth={3} />
      </button>
      {/* Page Up */}
      <button
        onClick={() => handlePageScroll('up')}
        className="flex-1 flex items-center justify-center border-r-2 border-black transition-none active:bg-black active:text-white will-change-transform"
        aria-label="Page Up"
      >
        <ChevronUp size={28} strokeWidth={3} />
      </button>
      {/* Page Down */}
      <button
        onClick={() => handlePageScroll('down')}
        className="flex-1 flex items-center justify-center transition-none active:bg-black active:text-white will-change-transform"
        aria-label="Page Down"
      >
        <ChevronDown size={28} strokeWidth={3} />
      </button>
    </nav>
  );
}