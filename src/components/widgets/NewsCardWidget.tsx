import React, { useState, useEffect, useCallback } from 'react'
import {
  Newspaper,
  ExternalLink,
  RotateCw,
  Globe,
  Flag,
  Sparkles,
  Cpu,
  TrendingUp,
  Atom,
  ChevronLeft,
  ChevronRight,
  Radio,
} from 'lucide-react'
import { WidgetConfig } from '../../types/widget'
import {
  fetchGoogleNews,
  NewsArticle,
  NewsCategory,
  NEWS_CATEGORIES,
  NEWS_COUNTRIES,
  formatTimeAgo,
} from '../../services/newsService'

interface NewsCardWidgetProps {
  config: WidgetConfig
  onUpdateConfig?: (newConfig: Partial<WidgetConfig>) => void
}

export const NewsCardWidget: React.FC<NewsCardWidgetProps> = ({ config, onUpdateConfig }) => {
  const [selectedCountry, setSelectedCountry] = useState<string>(config.newsCountry || 'IN')
  const [selectedCategory, setSelectedCategory] = useState<NewsCategory>(config.newsCategory || 'all')
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date())
  const [page, setPage] = useState<number>(0)
  const itemsPerPage = 4

  const loadNews = useCallback(
    async (cat: NewsCategory, ctry: string) => {
      setIsLoading(true)
      try {
        const data = await fetchGoogleNews(cat, ctry)
        if (data.articles && data.articles.length > 0) {
          setArticles(data.articles)
        }
        setLastRefreshed(new Date())
      } catch {
        // Handled via fallback
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    loadNews(selectedCategory, selectedCountry)
    setPage(0)
  }, [selectedCategory, selectedCountry, loadNews])

  // Periodic poll every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      loadNews(selectedCategory, selectedCountry)
    }, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [selectedCategory, selectedCountry, loadNews])

  // Auto-rotate pages every 18 seconds for passive viewing if auto-rotate is enabled
  useEffect(() => {
    if (config.newsAutoRotate === false || articles.length <= itemsPerPage) return
    const maxPages = Math.ceil(articles.length / itemsPerPage)
    const timer = setInterval(() => {
      setPage((prev) => (prev + 1) % maxPages)
    }, (config.newsRotateInterval || 18) * 1000)
    return () => clearInterval(timer)
  }, [articles.length, itemsPerPage, config.newsAutoRotate, config.newsRotateInterval])

  const handleCategorySelect = (cat: NewsCategory) => {
    setSelectedCategory(cat)
    if (onUpdateConfig) {
      onUpdateConfig({ newsCategory: cat })
    }
  }

  const handleCountrySelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = e.target.value
    setSelectedCountry(code)
    if (onUpdateConfig) {
      onUpdateConfig({ newsCountry: code })
    }
  }

  const maxPages = Math.ceil(articles.length / itemsPerPage) || 1
  const displayedArticles = articles.slice(page * itemsPerPage, (page + 1) * itemsPerPage)

  const getCategoryIcon = (id: NewsCategory) => {
    switch (id) {
      case 'all':
        return <Sparkles className="w-3 h-3 text-amber-400" />
      case 'local':
        return <Flag className="w-3 h-3 text-orange-400" />
      case 'world':
        return <Globe className="w-3 h-3 text-blue-400" />
      case 'tech':
        return <Cpu className="w-3 h-3 text-emerald-400" />
      case 'business':
        return <TrendingUp className="w-3 h-3 text-violet-400" />
      case 'science':
        return <Atom className="w-3 h-3 text-cyan-400" />
      default:
        return <Newspaper className="w-3 h-3" />
    }
  }

  return (
    <div className="flex flex-col h-full w-full select-none font-mono">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between pb-2 mb-1.5 border-b border-neutral-800/80 text-xs">
        <div className="flex items-center gap-1.5 font-semibold text-neutral-300">
          <Newspaper className="w-3.5 h-3.5 text-blue-400" />
          <span>Google News</span>
          <span className="text-[9px] px-1 py-0.2 rounded bg-neutral-800 text-emerald-400 border border-emerald-900/40 ml-0.5">
            LIVE
          </span>
        </div>

        {/* Region & Country Selector */}
        <div className="flex items-center gap-1.5">
          <select
            value={selectedCountry}
            onChange={handleCountrySelect}
            className="bg-neutral-900 text-neutral-300 border border-neutral-800 rounded px-1.5 py-0.5 text-[10px] focus:outline-none hover:border-neutral-700 cursor-pointer"
            title="Select news region/country"
          >
            {NEWS_COUNTRIES.map((ctry) => (
              <option key={ctry.code} value={ctry.code}>
                {ctry.flag} {ctry.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category Filter Horizontal Scrollbar */}
      <div className="flex items-center gap-1 pb-1.5 mb-1 overflow-x-auto scrollbar-none border-b border-neutral-800/40">
        {NEWS_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.id
          return (
            <button
              key={cat.id}
              onClick={() => handleCategorySelect(cat.id)}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] transition-all whitespace-nowrap ${
                isSelected
                  ? 'bg-neutral-800 text-white font-bold border border-neutral-700 shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900 border border-transparent'
              }`}
            >
              {getCategoryIcon(cat.id)}
              <span>{cat.label}</span>
            </button>
          )
        })}
      </div>

      {/* Headline Items Compact List (Eliminating awkward gaps) */}
      <div className="flex-1 flex flex-col gap-1.5 overflow-hidden">
        {isLoading && articles.length === 0 ? (
          <div className="flex-1 flex flex-col justify-center items-center py-6 text-neutral-500 space-y-2">
            <RotateCw className="w-4 h-4 animate-spin text-blue-400" />
            <span className="text-[11px]">Fetching headlines...</span>
          </div>
        ) : (
          displayedArticles.map((item) => (
            <a
              key={item.id}
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-2 rounded-lg bg-neutral-900/40 hover:bg-neutral-800/80 border border-neutral-800/70 hover:border-neutral-700 transition-all flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-sans font-medium text-neutral-200 group-hover:text-white line-clamp-2 leading-snug">
                  {item.title}
                </span>
                <ExternalLink className="w-3 h-3 text-neutral-600 group-hover:text-blue-400 shrink-0 mt-0.5 transition-colors" />
              </div>

              {/* Source Publisher and Timestamp */}
              <div className="flex items-center gap-2 mt-1 text-[10px] text-neutral-400">
                <span className="font-semibold text-blue-400/90 truncate max-w-[150px]">
                  {item.publisher}
                </span>
                <span className="text-neutral-600">•</span>
                <span className="text-neutral-400">{formatTimeAgo(item.timestamp)}</span>
              </div>
            </a>
          ))
        )}
      </div>

      {/* Widget Footer: Pager, Timestamp, and Refresh */}
      <div className="pt-1.5 border-t border-neutral-800/60 flex items-center justify-between text-[10px] text-neutral-400 mt-auto">
        <div className="flex items-center gap-1.5">
          <span className="flex items-center gap-1 text-emerald-400">
            <Radio className="w-2.5 h-2.5 animate-pulse" />
            <span>Updated {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </span>
        </div>

        {/* Carousel Page Navigation */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setPage((prev) => (prev > 0 ? prev - 1 : maxPages - 1))}
            className="p-1 rounded hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
            title="Previous page"
          >
            <ChevronLeft className="w-3 h-3" />
          </button>
          <span className="font-mono text-neutral-400 px-1">
            {page + 1}/{maxPages}
          </span>
          <button
            onClick={() => setPage((prev) => (prev + 1) % maxPages)}
            className="p-1 rounded hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
            title="Next page"
          >
            <ChevronRight className="w-3 h-3" />
          </button>

          <button
            onClick={() => loadNews(selectedCategory, selectedCountry)}
            title="Refresh news feed"
            className="p-1 rounded hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors ml-1"
          >
            <RotateCw className={`w-3 h-3 ${isLoading ? 'animate-spin text-blue-400' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  )
}
