import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { KindleLayout } from '@/components/KindleLayout';
import { api } from '@/lib/api';
import type { ArticleDetail } from '@shared/types';
import { toast } from 'sonner';
import { useReadStatusStore } from '@/hooks/use-read-status';
import { Loader2, ExternalLink } from 'lucide-react';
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
        toast.error('Failed to parse text for reader mode');
      } finally {
        setLoading(false);
      }
    };
    fetchArticle();
    window.scrollTo(0, 0);
  }, [url, articleId, markAsRead]);
  return (
    <KindleLayout showBack>
      <div className="max-w-2xl mx-auto py-6">
        {loading ? (
          <div className="text-center py-32 space-y-6 flex flex-col items-center">
            <Loader2 size={48} className="animate-spin" />
            <h2 className="text-2xl font-black uppercase tracking-widest">Refining Text...</h2>
            <p className="font-bold uppercase opacity-60 text-sm">Eliminating distractions for E-Ink</p>
          </div>
        ) : !article ? (
          <div className="text-center py-20 border-8 border-black bg-white px-6">
            <h2 className="text-3xl font-black uppercase">Extraction Failed</h2>
            <p className="mt-6 reading-text text-lg">Site security or formatting prevented the automatic extraction of this article.</p>
            <div className="mt-10">
              <a href={url || '#'} target="_blank" rel="noopener" className="kindle-button w-full !py-6 text-xl">
                VIEW ON SOURCE SITE <ExternalLink size={20} className="ml-2" />
              </a>
            </div>
          </div>
        ) : (
          <article className="space-y-12">
            <header className="space-y-8 border-b-8 border-black pb-10">
              <div className="flex items-center gap-3 text-sm font-black uppercase tracking-widest opacity-70">
                <span className="border-b-2 border-black">{article.sourceTitle}</span>
                <span>•</span>
                <span>{new Date(article.pubDate).toLocaleDateString()}</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-black leading-[1.05] uppercase tracking-tighter">
                {article.title}
              </h1>
            </header>
            <div
              className="reading-text text-2xl md:text-3xl prose prose-neutral max-w-none prose-p:mb-10 prose-img:border-4 prose-img:border-black prose-img:my-10 prose-h2:text-3xl prose-h2:font-black prose-h2:uppercase prose-h2:mt-16 prose-h2:mb-8 prose-li:mb-4"
              dangerouslySetInnerHTML={{ __html: article.content }}
            />
            <footer className="pt-16 border-t-8 border-black text-center space-y-10 mb-12">
              <div className="inline-block border-4 border-black px-6 py-2">
                <p className="font-black uppercase tracking-[0.3em] text-sm">End of Transmission</p>
              </div>
              <div className="space-y-4">
                <p className="reading-text text-lg italic opacity-70">Want to see the original formatting, comments, or interactive media?</p>
                <a
                  href={article.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kindle-button w-full !py-6 text-xl font-black"
                >
                  SOURCE SITE <ExternalLink size={20} className="ml-2" />
                </a>
              </div>
            </footer>
          </article>
        )}
      </div>
    </KindleLayout>
  );
}