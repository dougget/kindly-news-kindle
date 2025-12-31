import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { KindleLayout } from '@/components/KindleLayout';
import { api } from '@/lib/api';
import type { ArticleDetail } from '@shared/types';
import { toast } from 'sonner';
import { useReadStatusStore } from '@/hooks/use-read-status';
export function ArticleDetailPage() {
  const { username, articleId } = useParams();
  const [searchParams] = useSearchParams();
  const url = searchParams.get('url');
  const [article, setArticle] = useState<ArticleDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const markAsRead = useReadStatusStore(s => s.markAsRead);
  useEffect(() => {
    if (!url) return;
    const fetchArticle = async () => {
      try {
        setLoading(true);
        const data = await api.get<ArticleDetail>(`/api/articles/content?url=${encodeURIComponent(url)}`);
        setArticle(data);
        if (articleId) {
          markAsRead(articleId);
        }
      } catch (err: any) {
        toast.error('Failed to load article reader mode');
      } finally {
        setLoading(false);
      }
    };
    fetchArticle();
    window.scrollTo(0, 0);
  }, [url, articleId, markAsRead]);
  return (
    <KindleLayout showBack>
      <div className="max-w-2xl mx-auto py-4">
        {loading ? (
          <div className="text-center py-20 space-y-4">
            <h2 className="text-2xl font-black animate-pulse">EXTRACTING TEXT...</h2>
            <p className="font-bold uppercase opacity-60">Preparing distraction-free view</p>
          </div>
        ) : !article ? (
          <div className="text-center py-20 border-4 border-black">
            <h2 className="text-2xl font-black">COULD NOT LOAD CONTENT</h2>
            <p className="mt-4">
              <a href={url || '#'} target="_blank" rel="noopener" className="underline font-bold">
                OPEN ORIGINAL LINK
              </a>
            </p>
          </div>
        ) : (
          <article className="space-y-10">
            <header className="space-y-6 border-b-4 border-black pb-8">
              <div className="flex items-center gap-2 text-sm font-bold uppercase">
                <span>{article.sourceTitle}</span>
                <span>•</span>
                <span>{new Date(article.pubDate).toLocaleDateString()}</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-black leading-none uppercase">
                {article.title}
              </h1>
            </header>
            <div
              className="reading-text text-xl md:text-2xl prose prose-black max-w-none
                         [&>p]:mb-6 [&>img]:w-full [&>img]:h-auto [&>img]:border-4 [&>img]:border-black [&>img]:my-8
                         [&>h2]:text-3xl [&>h2]:font-black [&>h2]:uppercase [&>h2]:mt-12 [&>h2]:mb-6
                         [&>ul]:list-disc [&>ul]:pl-6 [&>ul]:mb-6 [&>li]:mb-2"
              dangerouslySetInnerHTML={{ __html: article.content }}
            />
            <footer className="pt-12 border-t-4 border-black text-center space-y-4">
              <p className="font-bold uppercase">End of Article</p>
              <a
                href={article.link}
                target="_blank"
                rel="noopener noreferrer"
                className="kindle-button w-full"
              >
                VIEW ORIGINAL SOURCE
              </a>
            </footer>
          </article>
        )}
      </div>
    </KindleLayout>
  );
}