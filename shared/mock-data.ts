import type { DemoItem } from './types';
export const MOCK_ITEMS: DemoItem[] = [
  { id: '1', name: 'Demo Item A', value: 42 },
  { id: '2', name: 'Demo Item B', value: 73 }
];
export interface CuratedFeed {
  title: string;
  url: string;
}
export interface CuratedCategory {
  category: string;
  feeds: CuratedFeed[];
}
export const CURATED_FEEDS: CuratedCategory[] = [
  {
    category: "Technology",
    feeds: [
      { title: "Hacker News", url: "https://news.ycombinator.com/rss" },
      { title: "TechCrunch", url: "https://techcrunch.com/feed/" },
      { title: "The Verge", url: "https://www.theverge.com/rss/index.xml" },
      { title: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/index" }
    ]
  },
  {
    category: "World News",
    feeds: [
      { title: "BBC News", url: "https://feeds.bbci.co.uk/news/rss.xml" },
      { title: "NYT Top Stories", url: "https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml" },
      { title: "Reuters World", url: "https://www.reutersagency.com/feed/?best-topics=world-news" },
      { title: "The Guardian", url: "https://www.theguardian.com/world/rss" }
    ]
  },
  {
    category: "Science & Space",
    feeds: [
      { title: "NASA Breaking News", url: "https://www.nasa.gov/rss/dyn/breaking_news.rss" },
      { title: "Scientific American", url: "https://www.scientificamerican.com/section/news/rss" },
      { title: "Science Daily", url: "https://www.sciencedaily.com/rss/top/science.xml" }
    ]
  },
  {
    category: "Culture & Life",
    feeds: [
      { title: "NPR Topics", url: "https://feeds.npr.org/1001/rss.xml" },
      { title: "The New Yorker", url: "https://www.newyorker.com/feed/everything" },
      { title: "Atlas Obscura", url: "https://www.atlasobscura.com/feeds/latest" }
    ]
  }
];