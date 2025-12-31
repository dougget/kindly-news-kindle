import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { KindleLayout } from '@/components/KindleLayout';
import { api } from '@/lib/api';
import type { ArticleDetail } from '@shared/types';
import { toast } from 'sonner';
import { useReadStatusStore } from '@/hooks/use-read-status';
import { 
  Loader2, 
  ExternalLink, 
  ArrowLeft, 
  Moon, 
  Sun, 
  Plus, 
  Minus, 
  ChevronUp, 
  ChevronDown 
} from 'lucide-react';
export function ArticleDetailPage() {
  const { username, articleId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const url = searchParams.get('url');
  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(() => parseFloat(localStorage.getItem('kindly_zoom') || '1.25'));
  const [isNightMode, setIsNightMode] = useState(() => localStorage.getItem('kindly_night') === 'true');
  const markAsRead = useReadStatusStore(s => s.markAsRead);
  useEffect(() => {
    if (!url) return;
    const fetchArticle = async () => {
      try {
        setLoading(true);
        const data = await api.get<ArticleDetail>(`/api/articles/content?url=${encodeURIComponent(url)}`);
        setArticle(data);
        if (articleId) markAsRead(articleId);
      } catch (err: any) {
        toast.error('Extraction failed');
      } finally {
        setLoading(false);
      }
    };
    fetchArticle();
    window.scrollTo(0, 0);
  }, [url, articleId, markAsRead]);
  useEffect(() => {
    document.documentElement.style.setProperty('--reader-font-size', `${zoomLevel}rem`);
    localStorage.setItem('kindly_zoom', zoomLevel.toString());
  }, [zoomLevel]);
  useEffect(() => {
    if (isNightMode) {
      document.body.classList.add('kindle-night-mode');
    } else {
      document.body.classList.remove('kindle-night-mode');
    }
    localStorage.setItem('kindly_night', isNightMode.toString());
  }, [isNightMode]);
  const handleScroll = (direction: 'up' | 'down') => {
    const scrollAmount = window.innerHeight * 0.8;
    window.scrollBy({ top: direction === 'down' ? scrollAmount : -scrollAmount, behavior: 'auto' });
  };
  const handleZoom = (type: 'in' | 'out') => {
    setZoomLevel(prev => {
      const next = type === 'in' ? prev + 0.2 : prev - 0.2;
      return Math.min(Math.max(next, 1.0), 2.2);
    });
  };
  const handleBack = useCallback(() => {
    navigate(`/${username}`);
  }, [navigate, username]);
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') handleScroll('down');
      if (e.key === 'ArrowUp') handleScroll('up');
      if (e.key === '+' || e.key === '=') handleZoom('in');
      if (e.key === '-' || e.key === '_') handleZoom('out');
      if (e.key === 'b' || e.key === 'Escape') handleBack();
      if (e.key === 'n') setIsNightMode(prev => !prev);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleBack]);
  return (
    <KindleLayout hideHeader hideFooter>
      <div className="max-w-2xl mx-auto pt-4 pb-20 overflow-visible">
        {loading ? (
          <div className="text-center py-32 space-y-6 flex flex-col items-center">
            <Loader2 size={48} className="animate-spin" />
            <h2 className="text-2xl font-black uppercase tracking-widest">Refining Text...</h2>
          </div>
        ) : !article ? (
          <div className="text-center py-20 border-8 border-black bg-white px-6">
            <h2 className="text-3xl font-black uppercase tracking-tight">Access Error</h2>
            <p className="mt-6 reading-text">Unable to isolate article content.</p>
            <a href={url || '#'} target="_blank" rel="noopener" className="kindle-button w-full mt-10">
              OPEN SOURCE <ExternalLink size={20} className="ml-2" />
            </a>
          </div>
        ) : (
          <article className="space-y-12">
            <header className="space-y-6 border-b-8 border-black pb-8">
              <div className="text-[10px] font-black uppercase tracking-widest opacity-70">
                {article.sourceTitle} • {new Date(article.pubDate).toLocaleDateString()}
              </div>
              <h1 className="text-4xl font-black leading-tight uppercase tracking-tighter">
                {article.title}
              </h1>
            </header>
            <div className="reading-text prose prose-neutral max-w-none prose-img:border-4 prose-img:border-black prose-p:mb-8 prose-headings:uppercase prose-headings:font-black prose-headings:tracking-tighter prose-li:mb-2 prose-ul:list-disc prose-ol:list-decimal">
              <div 
                style={{ fontSize: 'var(--reader-font-size)' }}
                dangerouslySetInnerHTML={{ __html: article.content }} 
              />
            </div>
            <footer className="pt-12 border-t-8 border-black text-center mb-20">
              <p className="font-black uppercase tracking-[0.3em] text-xs mb-8">End of Transmission</p>
              <a href={article.link} target="_blank" rel="noopener" className="kindle-button w-full transition-none active:bg-black active:text-white">
                VISIT SOURCE SITE <ExternalLink size={20} className="ml-2" />
              </a>
            </footer>
          </article>
        )}
      </div>
      {/* Reader Toolbar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t-4 border-black z-50 flex h-20 safe-area-bottom pb-4">
        <button onClick={handleBack} className="flex-1 flex items-center justify-center border-r-2 border-black hover:bg-black hover:text-white transition-none active:bg-black active:text-white" aria-label="Back">
          <ArrowLeft size={24} />
        </button>
        <button onClick={() => setIsNightMode(!isNightMode)} className="flex-1 flex items-center justify-center border-r-2 border-black hover:bg-black hover:text-white transition-none active:bg-black active:text-white" aria-label="Toggle Night Mode">
          {isNightMode ? <Sun size={24} /> : <Moon size={24} />}
        </button>
        <button onClick={() => handleZoom('out')} className="flex-1 flex items-center justify-center border-r-2 border-black hover:bg-black hover:text-white transition-none active:bg-black active:text-white" aria-label="Zoom Out">
          <Minus size={24} />
        </button>
        <button onClick={() => handleZoom('in')} className="flex-1 flex items-center justify-center border-r-2 border-black hover:bg-black hover:text-white transition-none active:bg-black active:text-white" aria-label="Zoom In">
          <Plus size={24} />
        </button>
        <button onClick={() => handleScroll('up')} className="flex-1 flex items-center justify-center border-r-2 border-black hover:bg-black hover:text-white transition-none active:bg-black active:text-white" aria-label="Page Up">
          <ChevronUp size={24} />
        </button>
        <button onClick={() => handleScroll('down')} className="flex-1 flex items-center justify-center hover:bg-black hover:text-white transition-none active:bg-black active:text-white" aria-label="Page Down">
          <ChevronDown size={24} />
        </button>
      </nav>
    </KindleLayout>
  );
}