export interface DemoItem {
  id: string;
  name: string;
  value: number;
}
export interface User {
  username: string;
  email: string;
  passwordHash: string;
  createdAt: number;
}
export interface Feed {
  id: string;
  url: string;
  title: string;
  addedAt: number;
}
export interface Article {
  id: string;
  title: string;
  link: string;
  pubDate: string;
  contentSnippet: string;
  sourceTitle: string;
  heroImage?: string;
}
export interface ArticleDetail extends Article {
  content: string;
}
export interface CachedFeeds {
  articles: Article[];
  timestamp: number;
}
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
export interface AuthResponse {
  user: {
    username: string;
    email: string;
  };
  token: string;
}
export interface NewsApiSource {
  id: string;
  name: string;
  description: string;
  url: string;
  category: string;
  language: string;
  country: string;
}
export interface NewsApiSourcesResponse {
  status: string;
  sources: NewsApiSource[];
}