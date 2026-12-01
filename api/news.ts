import type { IncomingMessage, ServerResponse } from 'node:http'

const newsCache = new Map<string, { data: any; timestamp: number }>()
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes cache per feed

const COUNTRY_PARAMS: Record<string, { hl: string; gl: string; ceid: string }> = {
  IN: { hl: 'en-IN', gl: 'IN', ceid: 'IN:en' },
  US: { hl: 'en-US', gl: 'US', ceid: 'US:en' },
  GB: { hl: 'en-GB', gl: 'GB', ceid: 'GB:en' },
  CA: { hl: 'en-CA', gl: 'CA', ceid: 'CA:en' },
  AU: { hl: 'en-AU', gl: 'AU', ceid: 'AU:en' },
  DE: { hl: 'de', gl: 'DE', ceid: 'DE:de' },
  FR: { hl: 'fr', gl: 'FR', ceid: 'FR:fr' },
  JP: { hl: 'ja', gl: 'JP', ceid: 'JP:ja' },
  SG: { hl: 'en-SG', gl: 'SG', ceid: 'SG:en' },
  AE: { hl: 'en-AE', gl: 'AE', ceid: 'AE:en' },
}

const buildFeedUrl = (category: string, countryCode: string): string => {
  const c = COUNTRY_PARAMS[countryCode.toUpperCase()] || COUNTRY_PARAMS.IN
  const params = `hl=${c.hl}&gl=${c.gl}&ceid=${c.ceid}`

  switch (category.toLowerCase()) {
    case 'local':
      return `https://news.google.com/rss?${params}`
    case 'world':
      return `https://news.google.com/rss/headlines/section/topic/WORLD?${params}`
    case 'tech':
      return `https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?${params}`
    case 'business':
      return `https://news.google.com/rss/headlines/section/topic/BUSINESS?${params}`
    case 'science':
      return `https://news.google.com/rss/headlines/section/topic/SCIENCE?${params}`
    case 'all':
    default:
      return `https://news.google.com/rss?${params}`
  }
}

const decodeHtml = (html: string) => {
  return html
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .trim()
}

const fetchRssFeed = async (feedUrl: string): Promise<any[]> => {
  try {
    const res = await fetch(feedUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'application/rss+xml, application/xml, text/xml, */*',
      },
      signal: AbortSignal.timeout(6000),
    })

    if (!res.ok) return []
    const xml = await res.text()

    const itemRegex = /<item>([\s\S]*?)<\/item>/g
    const items: any[] = []
    let match: RegExpExecArray | null

    while ((match = itemRegex.exec(xml)) !== null && items.length < 25) {
      const itemBlock = match[1]
      const rawTitle = (itemBlock.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || ''
      const link = (itemBlock.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || ''
      const pubDate = (itemBlock.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || ''
      const source = (itemBlock.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1] || ''

      let title = decodeHtml(rawTitle)
      let publisher = decodeHtml(source)

      if (!publisher && title.includes(' - ')) {
        const parts = title.split(' - ')
        publisher = parts.pop() || ''
        title = parts.join(' - ')
      } else if (title.includes(' - ') && publisher) {
        const parts = title.split(' - ')
        if (parts[parts.length - 1].trim().toLowerCase() === publisher.trim().toLowerCase()) {
          parts.pop()
          title = parts.join(' - ')
        }
      }

      if (title && link) {
        items.push({
          id: Math.random().toString(36).substring(2, 9),
          title,
          link: decodeHtml(link),
          publisher: publisher || 'Google News',
          pubDate,
          timestamp: pubDate ? new Date(pubDate).getTime() : Date.now(),
        })
      }
    }

    return items
  } catch {
    return []
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600')

  try {
    const urlObj = new URL(req.url || '/', 'http://localhost')
    const category = (urlObj.searchParams.get('category') || 'all').toLowerCase()
    const country = (urlObj.searchParams.get('country') || 'IN').toUpperCase()
    const cacheKey = `${country}_${category}`

    const cached = newsCache.get(cacheKey)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      res.statusCode = 200
      res.end(JSON.stringify(cached.data))
      return
    }

    let articles: any[] = []
    if (category === 'all') {
      const [localNews, worldNews] = await Promise.all([
        fetchRssFeed(buildFeedUrl('local', country)),
        fetchRssFeed(buildFeedUrl('world', country)),
      ])
      const maxLen = Math.max(localNews.length, worldNews.length)
      const seenTitles = new Set<string>()
      for (let i = 0; i < maxLen; i++) {
        if (localNews[i] && !seenTitles.has(localNews[i].title)) {
          seenTitles.add(localNews[i].title)
          articles.push(localNews[i])
        }
        if (worldNews[i] && !seenTitles.has(worldNews[i].title)) {
          seenTitles.add(worldNews[i].title)
          articles.push(worldNews[i])
        }
      }
    } else {
      articles = await fetchRssFeed(buildFeedUrl(category, country))
    }

    const payload = {
      category,
      country,
      updatedAt: new Date().toISOString(),
      articles: articles.slice(0, 30),
    }

    if (articles.length > 0) {
      newsCache.set(cacheKey, { data: payload, timestamp: Date.now() })
    }

    res.statusCode = 200
    res.end(JSON.stringify(payload))
  } catch (err) {
    res.statusCode = 500
    res.end(JSON.stringify({ error: (err as Error).message, articles: [] }))
  }
}
