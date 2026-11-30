export interface NewsArticle {
  id: string
  title: string
  link: string
  publisher: string
  pubDate: string
  timestamp: number
}

export interface NewsResponse {
  category: string
  country?: string
  updatedAt: string
  articles: NewsArticle[]
  error?: string
}

export type NewsCategory = 'all' | 'local' | 'world' | 'tech' | 'business' | 'science'

export interface NewsCountry {
  code: string
  name: string
  flag: string
}

export const NEWS_COUNTRIES: NewsCountry[] = [
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵' },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬' },
  { code: 'AE', name: 'UAE', flag: '🇦🇪' },
]

export const NEWS_CATEGORIES: { id: NewsCategory; label: string; icon: string }[] = [
  { id: 'all', label: 'Top Mix', icon: 'Sparkles' },
  { id: 'local', label: 'National', icon: 'Flag' },
  { id: 'world', label: 'World', icon: 'Globe' },
  { id: 'tech', label: 'Tech & AI', icon: 'Cpu' },
  { id: 'business', label: 'Markets', icon: 'TrendingUp' },
  { id: 'science', label: 'Science', icon: 'Atom' },
]

export async function fetchGoogleNews(
  category: NewsCategory = 'all',
  country: string = 'IN'
): Promise<NewsResponse> {
  try {
    const res = await fetch(`/api/news?category=${category}&country=${country}`)
    if (res.ok) {
      return await res.json()
    }
  } catch (err) {
    console.warn('Failed to fetch from news API, using offline fallback', err)
  }

  // Fallback offline dataset
  return {
    category,
    country,
    updatedAt: new Date().toISOString(),
    articles: [
      {
        id: 'fb-1',
        title: 'Space Agency advances next-generation orbital launch vehicle mission planning',
        link: 'https://news.google.com',
        publisher: 'The Hindu',
        pubDate: new Date().toUTCString(),
        timestamp: Date.now(),
      },
      {
        id: 'fb-2',
        title: 'Global markets assess economic growth indicators and central bank rate trajectories',
        link: 'https://news.google.com',
        publisher: 'Reuters',
        pubDate: new Date(Date.now() - 3600000).toUTCString(),
        timestamp: Date.now() - 3600000,
      },
      {
        id: 'fb-3',
        title: 'AI model efficiency leaps with sparse architectural hardware advancements',
        link: 'https://news.google.com',
        publisher: 'Ars Technica',
        pubDate: new Date(Date.now() - 7200000).toUTCString(),
        timestamp: Date.now() - 7200000,
      },
      {
        id: 'fb-4',
        title: 'Semiconductor initiatives accelerate high-performance chip fabrication timeline',
        link: 'https://news.google.com',
        publisher: 'Livemint',
        pubDate: new Date(Date.now() - 10800000).toUTCString(),
        timestamp: Date.now() - 10800000,
      },
      {
        id: 'fb-5',
        title: 'Space telescope captures unprecedented details of distant galactic cluster',
        link: 'https://news.google.com',
        publisher: 'BBC News',
        pubDate: new Date(Date.now() - 14400000).toUTCString(),
        timestamp: Date.now() - 14400000,
      },
    ],
  }
}

export function formatTimeAgo(timestamp: number): string {
  const diffMs = Date.now() - timestamp
  const diffMins = Math.floor(diffMs / (1000 * 60))
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays}d ago`
}
