import React, { useState, useMemo } from 'react';
import { CURATED_FEEDS } from '@shared/mock-data';
import { Search, Plus, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
interface DiscoverFeedsProps {
  onAdd: (url: string, title: string) => Promise<void>;
  existingUrls: string[];
}
export function DiscoverFeeds({ onAdd, existingUrls }: DiscoverFeedsProps) {
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState<string | null>(null);
  const filteredFeeds = useMemo(() => {
    return CURATED_FEEDS.map(cat => ({
      ...cat,
      feeds: cat.feeds.filter(f =>
        f.title.toLowerCase().includes(search.toLowerCase()) ||
        cat.category.toLowerCase().includes(search.toLowerCase())
      )
    })).filter(cat => cat.feeds.length > 0);
  }, [search]);
  const handleQuickAdd = async (url: string, title: string) => {
    setAdding(url);
    try {
      await onAdd(url, title);
    } finally {
      setAdding(null);
    }
  };
  return (
    <div className="space-y-8 pb-12">
      <div className="relative">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 opacity-50 pointer-events-none">
          <Search size={24} />
        </div>
        <input
          type="text"
          placeholder="SEARCH SOURCES..."
          className="kindle-input !pl-14 !py-4 !text-xl"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="space-y-12">
        {filteredFeeds.length === 0 ? (
          <div className="text-center py-16 border-4 border-dashed border-black">
            <p className="font-black uppercase text-xl">No sources found.</p>
          </div>
        ) : (
          filteredFeeds.map((cat) => (
            <section key={`category-${cat.category}`} className="space-y-6">
              <h3 className="text-2xl font-black bg-black text-white px-4 py-1 inline-block uppercase tracking-[0.1em]">
                {cat.category}
              </h3>
              <div className="grid gap-6">
                {cat.feeds.map((feed) => {
                  const isAdded = existingUrls.includes(feed.url);
                  // Ensure unique key even if feed is duplicated in categories
                  const itemKey = `feed-${cat.category}-${feed.url}`;
                  return (
                    <div key={itemKey} className="kindle-card flex items-center justify-between p-6 group">
                      <div className="flex-1 min-w-0 pr-6">
                        <h4 className="font-black text-xl truncate uppercase leading-tight">{feed.title}</h4>
                        <p className="text-xs font-mono opacity-50 truncate mt-1">{feed.url}</p>
                      </div>
                      <button
                        onClick={() => !isAdded && handleQuickAdd(feed.url, feed.title)}
                        disabled={isAdded || adding === feed.url}
                        className={cn(
                          "kindle-button !px-6 !py-3 !min-h-[52px] text-base",
                          isAdded && "bg-black text-white opacity-100"
                        )}
                      >
                        {adding === feed.url ? (
                          "..."
                        ) : isAdded ? (
                          <span className="flex items-center gap-2">
                            <Check size={20} /> <span className="hidden sm:inline">ADDED</span>
                          </span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <Plus size={20} /> <span className="hidden sm:inline">ADD</span>
                          </span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
}