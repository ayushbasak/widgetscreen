import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Layers,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
} from 'lucide-react'
import { WidgetConfig } from '../../types/widget'
import {
  fetchMultipleStocks,
  StockMarketData,
  TimeRange,
  MarketDataPoint,
} from '../../services/googleFinanceService'

interface StockOverviewWidgetProps {
  config: WidgetConfig
  theme?: 'dark' | 'light'
  onUpdateConfig?: (newConfig: Partial<WidgetConfig>) => void
}

const TIME_RANGES: TimeRange[] = ['1D', '1M', '1Y', 'YTD', '5Y', 'MAX']

export const DEFAULT_WATCHLIST_SYMBOLS = [
  'NSE:KOTAKBANK',
  'NSE:RELIANCE',
  'NSE:NIFTY',
  'BSE:SENSEX',
  'NASDAQ:NVDA',
  'BINANCE:BTCUSDT',
]

/**
 * Clean SVG Mini Line Graph for Google Finance mini cards
 */
const MiniLineGraph: React.FC<{
  points: MarketDataPoint[]
  previousClose: number
  range: TimeRange
  isPositive: boolean
}> = ({ points, previousClose, range, isPositive }) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)

  const coords = useMemo(() => {
    if (!points || points.length < 2) return null
    const prices = points.map((p) => p.price)
    if (range === '1D') prices.push(previousClose)

    const min = Math.min(...prices)
    const max = Math.max(...prices)
    const pRange = max - min || 1

    const width = 180
    const height = 55
    const pad = { top: 6, bottom: 6, left: 4, right: 4 }
    const plotW = width - pad.left - pad.right
    const plotH = height - pad.top - pad.bottom

    const ptCoords = points.map((p, idx) => ({
      x: pad.left + (idx / (points.length - 1)) * plotW,
      y: pad.top + plotH - ((p.price - min) / pRange) * plotH,
      price: p.price,
      label: p.label,
    }))

    let pathD = `M ${ptCoords[0].x} ${ptCoords[0].y}`
    for (let i = 1; i < ptCoords.length; i++) {
      pathD += ` L ${ptCoords[i].x} ${ptCoords[i].y}`
    }

    const areaD = `${pathD} L ${ptCoords[ptCoords.length - 1].x} ${height} L ${ptCoords[0].x} ${height} Z`

    const prevCloseY =
      range === '1D'
        ? pad.top + plotH - ((previousClose - min) / pRange) * plotH
        : null

    return { ptCoords, pathD, areaD, prevCloseY, width, height }
  }, [points, previousClose, range])

  if (!coords) return null

  const strokeColor = isPositive ? '#10b981' : '#ef4444'
  const gradId = `gf-mini-grad-${isPositive ? 'up' : 'down'}-${Math.abs(points[0]?.price || 0)}`

  return (
    <div className="relative w-full h-14 mt-1">
      <svg
        viewBox={`0 0 ${coords.width} ${coords.height}`}
        className="w-full h-full overflow-visible"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          const mouseX = e.clientX - rect.left
          const ratio = Math.max(0, Math.min(1, mouseX / rect.width))
          const idx = Math.round(ratio * (coords.ptCoords.length - 1))
          setHoverIndex(idx)
        }}
        onMouseLeave={() => setHoverIndex(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.25" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* 1D Dotted Previous Close Line */}
        {coords.prevCloseY !== null && (
          <line
            x1="0"
            y1={coords.prevCloseY}
            x2={coords.width}
            y2={coords.prevCloseY}
            stroke="rgba(148, 163, 184, 0.35)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        )}

        {/* Area Gradient Fill */}
        <path d={coords.areaD} fill={`url(#${gradId})`} />

        {/* Main Trend Line */}
        <path
          d={coords.pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Hover Point Indicator */}
        {hoverIndex !== null && coords.ptCoords[hoverIndex] && (
          <g>
            <circle
              cx={coords.ptCoords[hoverIndex].x}
              cy={coords.ptCoords[hoverIndex].y}
              r="3.5"
              fill={strokeColor}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          </g>
        )}
      </svg>

      {/* Hover Tooltip Overlay */}
      {hoverIndex !== null && coords.ptCoords[hoverIndex] && (
        <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-neutral-900/90 text-white text-[9px] font-mono px-1.5 py-0.5 rounded border border-neutral-700/80 shadow-md whitespace-nowrap z-10 pointer-events-none">
          {coords.ptCoords[hoverIndex].price.toFixed(2)} • {coords.ptCoords[hoverIndex].label}
        </div>
      )}
    </div>
  )
}

export const StockOverviewWidget: React.FC<StockOverviewWidgetProps> = ({
  config,
}) => {
  // Global timeframe selector for the entire watchlist (Requirement #3)
  const [activeRange, setActiveRange] = useState<TimeRange>('1D')
  const [stocksData, setStocksData] = useState<StockMarketData[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date())

  // Memoize symbols key as a stable string primitive to prevent infinite re-render cycles
  const symbolsKey = useMemo(() => {
    const rawSymbols = config.symbols && config.symbols.length > 0 ? config.symbols : DEFAULT_WATCHLIST_SYMBOLS
    return rawSymbols.slice(0, 6).join(',')
  }, [config.symbols])

  const watchlistSymbols = useMemo(() => {
    return symbolsKey.split(',').filter(Boolean)
  }, [symbolsKey])

  // Fetch data on timeframe change or manual refresh (Requirement #4)
  const loadWatchlist = useCallback(async (forceFresh = false, isSilent = false) => {
    if (!isSilent) setLoading(true)
    try {
      const syms = symbolsKey.split(',').filter(Boolean)
      const results = await fetchMultipleStocks(syms, activeRange, forceFresh)
      setStocksData(results)
      setLastRefreshed(new Date())
    } catch (err) {
      console.error('Failed to load watchlist:', err)
    } finally {
      if (!isSilent) setLoading(false)
    }
  }, [symbolsKey, activeRange])

  useEffect(() => {
    loadWatchlist()
  }, [loadWatchlist])

  // Periodic Auto-Sync for Market Watchlist (every 30s)
  useEffect(() => {
    const timer = setInterval(() => {
      // Background silent refresh
      loadWatchlist(true, true)
    }, 30000)

    return () => clearInterval(timer)
  }, [loadWatchlist])

  return (
    <div className="flex flex-col h-full w-full select-none justify-between font-sans">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-neutral-800/60 text-xs">
        {/* Title and Count */}
        <div className="flex items-center gap-1.5 uppercase tracking-wider text-neutral-300 font-semibold text-[11px] font-mono">
          <Layers className="w-3.5 h-3.5 text-emerald-400" />
          <span>MARKET WATCHLIST</span>
          <span className="text-[10px] text-neutral-500 font-normal">
            ({stocksData.length}/6)
          </span>
        </div>

        {/* Global Timeframe Selector Tabs (1D, 1M, 1Y, YTD, 5Y, MAX) & Refresh Button */}
        <div className="flex items-center gap-2">
          {/* Timeframe Bar for the Entire Widget */}
          <div className="flex items-center gap-0.5 bg-neutral-900/60 p-0.5 rounded-lg border border-neutral-800 font-mono text-[10px]">
            {TIME_RANGES.map((rng) => {
              const isActive = activeRange === rng
              return (
                <button
                  key={rng}
                  onClick={() => setActiveRange(rng)}
                  className={`px-2 py-0.5 rounded font-semibold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                  }`}
                >
                  {rng}
                </button>
              )
            })}
          </div>

          {/* Simple Refresh Button (Requirement #4) */}
          <button
            onClick={() => loadWatchlist(true)}
            disabled={loading}
            title="Refresh Watchlist Quotes"
            className="p-1 rounded-md bg-neutral-900/80 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800 transition-colors flex items-center gap-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
          </button>

          {/* Google Finance Source Pill */}
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-900/50 px-2 py-0.5 rounded-full hidden sm:inline">
            Google Finance
          </span>
        </div>
      </div>

      {/* Grid of up to 6 Stock Cards (Requirement #5: simple line graph, price, growth percentage) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 flex-1 items-stretch">
        {loading && stocksData.length === 0 ? (
          watchlistSymbols.map((sym) => (
            <div
              key={sym}
              className="p-2.5 rounded-lg bg-neutral-900/40 border border-neutral-800/60 animate-pulse flex flex-col justify-between h-[155px]"
            >
              <div className="space-y-1">
                <div className="h-2.5 w-16 bg-neutral-800 rounded" />
                <div className="h-3.5 w-20 bg-neutral-700/80 rounded" />
              </div>
              <div className="h-5 w-24 bg-neutral-800 rounded my-1" />
              <div className="h-12 w-full bg-neutral-800/40 rounded" />
            </div>
          ))
        ) : (
          stocksData.map((stock) => {
          // Calculate growth relative to start of period or previous close
          const basePrice = activeRange === '1D' ? stock.previousClose : stock.points[0]?.price || stock.price
          const delta = Number((stock.price - basePrice).toFixed(2))
          const growthPercent = Number(((delta / (basePrice || 1)) * 100).toFixed(2))
          const isPositive = delta >= 0

          return (
            <div
              key={stock.symbol}
              className="p-2.5 rounded-lg bg-neutral-900/60 border border-neutral-800/80 hover:border-neutral-700/80 transition-all flex flex-col justify-between shadow-sm relative group"
            >
              {/* Header: Ticker & Growth Percentage */}
              <div className="flex items-start justify-between gap-1">
                <div className="truncate">
                  {/* <STOCKEXCHANGE>:<STOCKNAME> format badge */}
                  <span className="font-mono font-bold text-[10px] text-neutral-400 block truncate" title={stock.symbol}>
                    {stock.symbol}
                  </span>
                  <span className="font-semibold text-xs text-white truncate block max-w-[90px]" title={stock.name}>
                    {stock.shortName || stock.name}
                  </span>
                </div>

                {/* Growth Percentage Badge */}
                <div
                  className={`flex items-center text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
                    isPositive
                      ? 'text-emerald-400 bg-emerald-950/40 border border-emerald-900/40'
                      : 'text-red-400 bg-red-950/40 border border-red-950/50'
                  }`}
                >
                  {isPositive ? (
                    <ArrowUpRight className="w-3 h-3 mr-0.5" />
                  ) : (
                    <ArrowDownRight className="w-3 h-3 mr-0.5" />
                  )}
                  <span>{isPositive ? '+' : ''}{growthPercent}%</span>
                </div>
              </div>

              {/* Price Display */}
              <div className="mt-1 font-mono text-sm sm:text-base font-bold text-white flex items-baseline gap-1">
                <span>{stock.currencySymbol}{stock.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span className="text-[9px] text-neutral-500 font-normal">{stock.currency}</span>
              </div>

              {/* Simple Line Graph */}
              <MiniLineGraph
                points={stock.points}
                previousClose={stock.previousClose}
                range={activeRange}
                isPositive={isPositive}
              />

              {/* Bottom Subtle Day Range Hint */}
              <div className="flex justify-between items-center text-[9px] text-neutral-500 font-mono mt-1 pt-1 border-t border-neutral-800/40">
                <span>L: {stock.dayLow.toLocaleString()}</span>
                <span>H: {stock.dayHigh.toLocaleString()}</span>
              </div>
            </div>
          )
        }))}
      </div>

      {/* Footer Update Notice */}
      <div className="flex items-center justify-between text-[10px] text-neutral-500 font-mono pt-1 mt-1 border-t border-neutral-800/40">
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          <span>Showing {activeRange} price action</span>
        </span>
        <span>
          Refreshed {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>
      </div>
    </div>
  )
}
