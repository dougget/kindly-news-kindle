import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { KindleLayout } from '@/components/KindleLayout';
import { api } from '@/lib/api';
import type { ArticleDetail } from '@shared/types';
import { toast } from 'sonner';
import { useReadStatusStore } from '@/hooks/use-read-status';
import { 
  useToggleNightMode, 
  useIncrementZoom, 
  useDecrementZoom 
} from '@/hooks/use-reader-store';
import {
  Loader2,
  ExternalLink
} from 'lucide-react';
export function ArticleDetailPage() {
  const { username, articleId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const url = searchParams.get('url');
  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const markAsRead = useReadStatusStore(s => s.markAsRead);
  const toggleNightMode = useToggleNightMode();
  const incrementZoom = useIncrementZoom();
  const decrementZoom = useDecrementZoom();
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
  const handlePageScroll = (direction: 'up' | 'down') => {
    const scrollAmount = window.innerHeight * 0.8;
    window.scrollBy({ top: direction === 'down' ? scrollAmount : -scrollAmount, behavior: 'auto' });
  };
  const handleBack = useCallback(() => {
    navigate(`/${username}`);
  }, [navigate, username]);
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') handlePageScroll('down');
      if (e.key === 'ArrowUp') handlePageScroll('up');
      if (e.key === '+' || e.key === '=') incrementZoom();
      if (e.key === '-' || e.key === '_') decrementZoom();
      if (e.key === 'b' || e.key === 'Escape') handleBack();
      if (e.key === 'n') toggleNightMode();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleBack, incrementZoom, decrementZoom, toggleNightMode]);
  return (
    <KindleLayout 
      hideHeader 
      hideFooter 
      showBack 
      showZoom
      onPageUp={() => handlePageScroll('up')}
      onPageDown={() => handlePageScroll('down')}
    >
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
                {article.sourceTitle} �� {new Date(article.pubDate).toLocaleDateString()}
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
    </KindleLayout>
  );
}