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
      const scrollAmount = window.innerHeight * 0.8;
      window.scrollBy({ 
        top: direction === 'down' ? scrollAmount : -scrollAmount, 
        behavior: 'auto' 
      });
    }
  };
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t-4 border-black z-50 flex h-20 safe-area-bottom pb-4 select-none">
      {/* Back Button */}
      <button 
        onClick={onBack} 
        disabled={!onBack}
        className={cn(
          "flex-1 flex items-center justify-center border-r-2 border-black transition-none active:bg-black active:text-white",
          !onBack && "opacity-20 grayscale pointer-events-none"
        )} 
        aria-label="Back"
      >
        <ArrowLeft size={24} />
      </button>
      {/* Night Mode Toggle */}
      <button 
        onClick={toggleNightMode} 
        className="flex-1 flex items-center justify-center border-r-2 border-black transition-none active:bg-black active:text-white" 
        aria-label="Toggle Night Mode"
      >
        {isNightMode ? <Sun size={24} /> : <Moon size={24} />}
      </button>
      {/* Zoom Controls */}
      <button 
        onClick={decrementZoom} 
        disabled={!showZoom}
        className={cn(
          "flex-1 flex items-center justify-center border-r-2 border-black transition-none active:bg-black active:text-white",
          !showZoom && "opacity-20 grayscale pointer-events-none"
        )} 
        aria-label="Zoom Out"
      >
        <Minus size={24} />
      </button>
      <button 
        onClick={incrementZoom} 
        disabled={!showZoom}
        className={cn(
          "flex-1 flex items-center justify-center border-r-2 border-black transition-none active:bg-black active:text-white",
          !showZoom && "opacity-20 grayscale pointer-events-none"
        )} 
        aria-label="Zoom In"
      >
        <Plus size={24} />
      </button>
      {/* Page Navigation */}
      <button 
        onClick={() => handlePageScroll('up')} 
        className="flex-1 flex items-center justify-center border-r-2 border-black transition-none active:bg-black active:text-white" 
        aria-label="Page Up"
      >
        <ChevronUp size={24} />
      </button>
      <button 
        onClick={() => handlePageScroll('down')} 
        className="flex-1 flex items-center justify-center transition-none active:bg-black active:text-white" 
        aria-label="Page Down"
      >
        <ChevronDown size={24} />
      </button>
    </nav>
  );
}