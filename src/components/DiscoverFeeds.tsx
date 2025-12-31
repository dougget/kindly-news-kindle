import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Plus, Check, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { NewsApiSource, NewsApiSourcesResponse } from '@shared/types';
interface DiscoverFeedsProps {
  onAdd: (url: string, title: string) => Promise<void>;
  existingUrls: string[];
}
const CATEGORIES = [
  "general", "business", "technology", "science", "sports", "entertainment", "health"
];
export function DiscoverFeeds({ onAdd, existingUrls }: DiscoverFeedsProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [adding, setAdding] = useState<string | null>(null);
  // Note: For a production app, the API key should be handled via a backend proxy 
  // to avoid exposure, but here we follow the request to use environment variables.
  const API_KEY = import.meta.env.VITE_NEWSAPI_KEY || '';
  const { data, isLoading, error } = useQuery({
    queryKey: ['news-sources'],
    queryFn: async () => {
      const response = await fetch(`https://newsapi.org/v2/sources?language=en&apiKey=${API_KEY}`);
      if (!response.ok) {
        const errData = await response.json().catch(() => ({ message: 'Failed to fetch' }));
        throw new Error(errData.message || 'Failed to fetch sources');
      }
      const result = await response.json() as NewsApiSourcesResponse;
      return result.sources;
    },
    staleTime: 1000 * 60 * 60, // 1 hour
    enabled: !!API_KEY
  });
  const filteredSources = useMemo(() => {
    if (!data) return [];
    return data.filter(source => {
      const matchesSearch = source.name.toLowerCase().includes(search.toLowerCase()) || 
                           source.description.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = selectedCategory === 'all' || source.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [data, search, selectedCategory]);
  const handleQuickAdd = async (url: string, title: string) => {
    setAdding(url);
    try {
      // Logic: NewsAPI provides homepage URLs. Our backend's RSS parser 
      // is expected to attempt to resolve the feed from the HTML of these homepages.
      await onAdd(url, title);
    } finally {
      setAdding(null);
    }
  };
  if (!API_KEY) {
    return (
      <div className="kindle-card border-dashed flex flex-col items-center justify-center p-12 text-center space-y-4">
        <AlertCircle size={48} />
        <h3 className="text-xl font-black uppercase">NewsAPI Key Missing</h3>
        <p className="reading-text opacity-70">Please configure VITE_NEWSAPI_KEY to enable dynamic discovery.</p>
      </div>
    );
  }
  return (
    <div className="space-y-8 pb-12">
      <div className="space-y-4">
        <div className="relative">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none">
            <Search size={24} />
          </div>
          <input
            type="text"
            placeholder="SEARCH NEWS SOURCES..."
            className="kindle-input !pl-14 !py-4 !text-xl"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory('all')}
            className={cn(
              "kindle-button !px-4 !py-1 !text-xs !min-h-[40px] uppercase font-bold",
              selectedCategory === 'all' ? "bg-black text-white" : "bg-white text-black"
            )}
          >
            All
          </button>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "kindle-button !px-4 !py-1 !text-xs !min-h-[40px] uppercase font-bold",
                selectedCategory === cat ? "bg-black text-white" : "bg-white text-black"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>
      {isLoading ? (
        <div className="space-y-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="kindle-card h-32 animate-pulse bg-gray-50 border-gray-200" />
          ))}
          <div className="flex justify-center py-8">
            <Loader2 className="animate-spin" size={32} />
          </div>
        </div>
      ) : error ? (
        <div className="kindle-card border-black flex flex-col items-center justify-center p-12 text-center space-y-4">
          <AlertCircle size={48} />
          <h3 className="text-xl font-black uppercase">Loading Failed</h3>
          <p className="reading-text opacity-70">{(error as Error).message}</p>
        </div>
      ) : filteredSources.length === 0 ? (
        <div className="text-center py-16 border-4 border-dashed border-black">
          <p className="font-black uppercase text-xl">No sources found.</p>
        </div>
      ) : (
        <div className="grid gap-6">
          {filteredSources.map((source) => {
            const isAdded = existingUrls.some(url => url.includes(source.url) || source.url.includes(url));
            return (
              <div key={source.id} className="kindle-card flex flex-col sm:flex-row items-start sm:items-center justify-between p-6 gap-6">
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="bg-black text-white text-[10px] px-2 py-0.5 font-bold uppercase tracking-widest">
                      {source.category}
                    </span>
                    <span className="text-[10px] font-bold uppercase opacity-50">
                      {source.country}
                    </span>
                  </div>
                  <h4 className="font-black text-2xl uppercase leading-tight">{source.name}</h4>
                  <p className="reading-text text-sm opacity-80 line-clamp-2">{source.description}</p>
                </div>
                <button
                  onClick={() => !isAdded && handleQuickAdd(source.url, source.name)}
                  disabled={isAdded || adding === source.url}
                  className={cn(
                    "kindle-button w-full sm:w-auto !px-8 !py-4 !min-h-[52px] text-base",
                    isAdded && "bg-black text-white opacity-100"
                  )}
                >
                  {adding === source.url ? (
                    "..."
                  ) : isAdded ? (
                    <span className="flex items-center gap-2">
                      <Check size={20} /> ADDED
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Plus size={20} /> ADD
                    </span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
      <p className="text-[10px] font-bold uppercase tracking-widest opacity-50 text-center">
        Powered by NewsAPI.org
      </p>
    </div>
  );
}