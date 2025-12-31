import React, { useEffect, useState, useCallback, useMemo } from 'react';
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

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
    return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  };
  const handlePageScroll = useCallback((direction: 'up' | 'down') => {
    const scrollAmount = window.innerHeight * 0.85;
    window.scrollBy({ top: direction === 'down' ? scrollAmount : -scrollAmount, behavior: 'auto' });
  }, []);
  const handleBack = useCallback(() => {
    navigate(`/${username}`);
  }, [navigate, username]);
  useEffect(() => {
    if (!url) return;
    const fetchArticle = async () => {
      try {
        setLoading(true);
        const data = await api.get<ArticleDetail>(`/api/articles/content?url=${encodeURIComponent(url)}`);
        setArticle(data);
        if (articleId && data.id === articleId) markAsRead(articleId);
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
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
        handlePageScroll('down');
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        handlePageScroll('up');
      }
      if (e.key === '+' || e.key === '=') incrementZoom();
      if (e.key === '-' || e.key === '_') decrementZoom();
      if (e.key === 'b' || e.key === 'Escape') handleBack();
      if (e.key === 'n') toggleNightMode();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleBack, handlePageScroll, incrementZoom, decrementZoom, toggleNightMode]);
  return (
    <KindleLayout
      hideHeader
      hideFooter
      showBack
      showZoom
      onPageUp={() => handlePageScroll('up')}
      onPageDown={() => handlePageScroll('down')}
    >
      <div className="max-w-2xl mx-auto pt-4 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] overflow-visible">
        {loading ? (
          <div className="text-center py-40 space-y-8 flex flex-col items-center">
            <Loader2 size={64} className="animate-spin text-black" />
            <h2 className="text-3xl font-black uppercase tracking-widest">REFINING TEXT...</h2>
            <p className="text-sm font-bold opacity-60">Removing distractions for E-Ink</p>
          </div>
        ) : !article ? (
          <div className="text-center py-24 border-8 border-black bg-white px-8">
            <h2 className="text-4xl font-black uppercase tracking-tight">ACCESS ERROR</h2>
            <p className="mt-8 reading-text text-xl">The requested content could not be parsed into reader mode.</p>
            <a href={url || '#'} target="_blank" rel="noopener" className="kindle-button w-full mt-12 !py-6">
              OPEN DIRECTLY <ExternalLink size={24} className="ml-3" />
            </a>
          </div>
        ) : (
          <article className="space-y-12">
            <header className="space-y-6 border-b-8 border-black pb-10">
              <div className="flex justify-between items-center text-[12px] font-black uppercase tracking-widest opacity-80">
                <span>{article.sourceTitle}</span>
                <span>{formatDate(article.pubDate)}</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-black leading-[1.1] uppercase tracking-tighter">
                {article.title}
              </h1>
            </header>
            <div className="reading-text prose prose-neutral max-w-none prose-img:border-4 prose-img:border-black prose-p:mb-10 prose-headings:uppercase prose-headings:font-black prose-headings:tracking-tighter prose-li:mb-4 prose-ul:list-disc prose-ol:list-decimal">
              <div
                className="article-content-wrapper"
                style={{ fontSize: 'var(--reader-font-size)' }}
                dangerouslySetInnerHTML={{ __html: article.content }}
              />
            </div>
            <footer className="pt-16 border-t-8 border-black text-center mt-20">
              <p className="font-black uppercase tracking-[0.4em] text-sm mb-12">End of Transmission</p>
              <div className="space-y-4">
                <a href={article.link} target="_blank" rel="noopener" className="kindle-button w-full !py-6 !text-xl transition-none active:bg-black active:text-white">
                  VISIT ORIGINAL SITE <ExternalLink size={24} className="ml-3" />
                </a>
                <button onClick={handleBack} className="kindle-button w-full !py-6 !text-xl !bg-white !text-black border-4">
                  RETURN TO DASHBOARD
                </button>
              </div>
            </footer>
          </article>
        )}
      </div>
    </KindleLayout>
  );
}