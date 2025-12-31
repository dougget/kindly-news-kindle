import React, { useState } from 'react';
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
  const filteredFeeds = CURATED_FEEDS.map(cat => ({
    ...cat,
    feeds: cat.feeds.filter(f => 
      f.title.toLowerCase().includes(search.toLowerCase()) || 
      cat.category.toLowerCase().includes(search.toLowerCase())
    )
  })).filter(cat => cat.feeds.length > 0);
  const handleQuickAdd = async (url: string, title: string) => {
    setAdding(url);
    try {
      await onAdd(url, title);
    } finally {
      setAdding(null);
    }
  };
  return (
    <div className="space-y-8">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-50" size={20} />
        <input
          type="text"
          placeholder="SEARCH SOURCES..."
          className="kindle-input !pl-12"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="space-y-10">
        {filteredFeeds.length === 0 ? (
          <div className="text-center py-12 border-4 border-dashed border-black">
            <p className="font-bold uppercase">No matching sources found.</p>
          </div>
        ) : (
          filteredFeeds.map((cat) => (
            <section key={cat.category} className="space-y-4">
              <h3 className="text-xl font-black bg-black text-white px-3 py-1 inline-block uppercase tracking-widest">
                {cat.category}
              </h3>
              <div className="grid gap-4">
                {cat.feeds.map((feed) => {
                  const isAdded = existingUrls.includes(feed.url);
                  return (
                    <div key={feed.url} className="kindle-card flex items-center justify-between p-4 group">
                      <div className="flex-1 min-w-0 pr-4">
                        <h4 className="font-black text-lg truncate uppercase">{feed.title}</h4>
                        <p className="text-[10px] font-mono opacity-60 truncate">{feed.url}</p>
                      </div>
                      <button
                        onClick={() => !isAdded && handleQuickAdd(feed.url, feed.title)}
                        disabled={isAdded || adding === feed.url}
                        className={cn(
                          "kindle-button !px-4 !py-2 !min-h-0 text-sm",
                          isAdded && "opacity-50 cursor-default bg-black text-white"
                        )}
                      >
                        {adding === feed.url ? (
                          "..."
                        ) : isAdded ? (
                          <><Check size={16} className="mr-1" /> ADDED</>
                        ) : (
                          <><Plus size={16} className="mr-1" /> ADD</>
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