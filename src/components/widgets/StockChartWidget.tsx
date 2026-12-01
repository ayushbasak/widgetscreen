import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import {
  TrendingUp,
  RefreshCw,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react'
import { WidgetConfig } from '../../types/widget'
import {
  fetchGoogleFinanceData,
  getMarketStatus,
  StockMarketData,
  TimeRange,
  MarketStatus,
} from '../../services/googleFinanceService'

interface StockChartWidgetProps {
  config: WidgetConfig
  theme?: 'dark' | 'light'
  onUpdateConfig?: (newConfig: Partial<WidgetConfig>) => void
}

const TIME_RANGES: TimeRange[] = ['1D', '1M', 'YTD', '1Y', '5Y', 'MAX']

const QUICK_PICKS = [
  { label: 'KOTAKBANK', symbol: 'NSE:KOTAKBANK' },
  { label: 'NIFTY 50', symbol: 'NSE:NIFTY' },
  { label: 'SENSEX', symbol: 'BSE:SENSEX' },
  { label: 'RELIANCE', symbol: 'NSE:RELIANCE' },
  { label: 'TCS', symbol: 'NSE:TCS' },
  { label: 'TOYOTA', symbol: 'TSE:7203.T' },
  { label: 'NVDA', symbol: 'NASDAQ:NVDA' },
  { label: 'AAPL', symbol: 'NASDAQ:AAPL' },
  { label: 'SPY', symbol: 'AMEX:SPY' },
  { label: 'BTC', symbol: 'BINANCE:BTCUSDT' },
]

export const StockChartWidget: React.FC<StockChartWidgetProps> = ({
  config,
  onUpdateConfig,
}) => {
  const symbol = config.symbol || 'NSE:KOTAKBANK'
  const [activeRange, setActiveRange] = useState<TimeRange>('1D')
  const [data, setData] = useState<StockMarketData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [marketStatus, setMarketStatus] = useState<MarketStatus>(() => getMarketStatus(symbol))
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date())

  // Interactive Hover Scrubber
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const chartSvgRef = useRef<SVGSVGElement>(null)

  // Load data function
  const loadData = useCallback(async (isSilent = false, forceFresh = false) => {
    if (!isSilent) setLoading(true)
    try {
      const result = await fetchGoogleFinanceData(symbol, activeRange, forceFresh)
      setData(result)
      setLastRefreshed(new Date())
      setMarketStatus(getMarketStatus(symbol))
    } catch (err) {
      console.error('Failed to load Google Finance data:', err)
    } finally {
      if (!isSilent) setLoading(false)
    }
  }, [symbol, activeRange])

  // Update market status when symbol changes
  useEffect(() => {
    setMarketStatus(getMarketStatus(symbol))
  }, [symbol])

  // Initial fetch and range change
  useEffect(() => {
    loadData()
  }, [loadData])

  // Continuous market monitoring & Auto-Polling ticker:
  // Runs every 15s. Continuously re-checks if market is open/closed.
  // When market is open (or crypto), silently fetches latest live price data.
  useEffect(() => {
    // Initial check
    const status = getMarketStatus(symbol)
    setMarketStatus(status)

    const pollTimer = setInterval(() => {
      const liveCheck = getMarketStatus(symbol)
      setMarketStatus(liveCheck)
      if (liveCheck.isOpen) {
        loadData(true, true) // Silent background refresh with fresh network fetch
      }
    }, 15000) // 15 seconds polling

    return () => clearInterval(pollTimer)
  }, [symbol, loadData])

  const handleSelectSymbol = (newSym: string) => {
    if (onUpdateConfig) {
      onUpdateConfig({ symbol: newSym })
    }
  }

  // Active or Hovered price display
  const activePoint = useMemo(() => {
    if (!data || data.points.length === 0) return null
    if (hoverIndex !== null && data.points[hoverIndex]) {
      return data.points[hoverIndex]
    }
    return data.points[data.points.length - 1]
  }, [data, hoverIndex])

  // Delta calculation relative to period start or previous close
  const displayMetrics = useMemo(() => {
    if (!data || !activePoint || data.points.length === 0) {
      return { price: 0, change: 0, changePercent: 0, isPositive: true }
    }
    const currentP = activePoint.price
    const baseP = activeRange === '1D' ? data.previousClose : data.points[0].price
    const change = Number((currentP - baseP).toFixed(2))
    const changePercent = Number(((change / (baseP || 1)) * 100).toFixed(2))
    return {
      price: currentP,
      change,
      changePercent,
      isPositive: change >= 0,
    }
  }, [data, activePoint, activeRange])

  // Chart SVG Coordinates calculation
  const chartCoordinates = useMemo(() => {
    if (!data || data.points.length < 2) return null
    const points = data.points
    const prices = points.map((p) => p.price)

    // For 1D, include previous close in range calculations
    if (activeRange === '1D') {
      prices.push(data.previousClose)
    }

    const minPrice = Math.min(...prices)
    const maxPrice = Math.max(...prices)
    const priceRange = maxPrice - minPrice || 1

    const width = 800
    const height = 240
    const padding = { top: 15, bottom: 25, left: 10, right: 10 }

    const plotWidth = width - padding.left - padding.right
    const plotHeight = height - padding.top - padding.bottom

    const coords = points.map((pt, idx) => {
      const x = padding.left + (idx / (points.length - 1)) * plotWidth
      const y = padding.top + plotHeight - ((pt.price - minPrice) / priceRange) * plotHeight
      return { x, y, point: pt }
    })

    // Construct smooth path string
    let pathD = `M ${coords[0].x} ${coords[0].y}`
    for (let i = 1; i < coords.length; i++) {
      pathD += ` L ${coords[i].x} ${coords[i].y}`
    }

    // Construct area fill path closing at bottom
    const areaD = `${pathD} L ${coords[coords.length - 1].x} ${height - padding.bottom} L ${coords[0].x} ${height - padding.bottom} Z`

    // Previous close baseline line Y coordinate
    let prevCloseY: number | null = null
    if (activeRange === '1D') {
      prevCloseY = padding.top + plotHeight - ((data.previousClose - minPrice) / priceRange) * plotHeight
    }

    return {
      coords,
      pathD,
      areaD,
      minPrice,
      maxPrice,
      prevCloseY,
      width,
      height,
      padding,
    }
  }, [data, activeRange])

  // Mouse move handler for interactive scrubber
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!chartCoordinates || !chartSvgRef.current) return
    const rect = chartSvgRef.current.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    const svgX = (mouseX / rect.width) * chartCoordinates.width

    let closestIdx = 0
    let closestDist = Infinity
    chartCoordinates.coords.forEach((coord, idx) => {
      const dist = Math.abs(coord.x - svgX)
      if (dist < closestDist) {
        closestDist = dist
        closestIdx = idx
      }
    })
    setHoverIndex(closestIdx)
  }

  const handleMouseLeave = () => {
    setHoverIndex(null)
  }

  const strokeColor = displayMetrics.isPositive ? '#10b981' : '#ef4444'
  const fillColorId = displayMetrics.isPositive ? 'gf-gradient-green' : 'gf-gradient-red'

  return (
    <div className="flex flex-col h-full w-full select-none justify-between font-sans">
      {/* Top Quick Switcher Bar */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-neutral-800/60 overflow-x-auto gap-2 text-xs">
        <div className="flex items-center gap-1.5 text-neutral-400 font-mono text-[11px] whitespace-nowrap">
          <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          <span>GOOGLE FINANCE</span>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5">
          {QUICK_PICKS.map((item) => {
            const isSelected = symbol === item.symbol
            return (
              <button
                key={item.symbol}
                onClick={() => handleSelectSymbol(item.symbol)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Google Finance Stock Header & Status */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
        <div>
          {/* Company Name & Ticker */}
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white truncate max-w-[400px]">
              {data?.name || symbol}
            </h2>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-neutral-800/80 text-neutral-400 border border-neutral-700/60 shrink-0">
              {symbol}
            </span>
          </div>

          {/* Large Price Display */}
          <div className="flex items-baseline gap-2.5 mt-1">
            <span className="text-3xl sm:text-4xl font-extrabold tracking-tight font-mono text-white">
              {data ? `${data.currencySymbol}${displayMetrics.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '--'}
            </span>
            <span className="text-xs text-neutral-400 font-mono font-semibold">
              {data?.currency || 'INR'}
            </span>

            {/* Change pill */}
            <div
              className={`flex items-center gap-1 font-mono text-sm font-bold px-2 py-0.5 rounded-md ${
                displayMetrics.isPositive
                  ? 'text-emerald-400 bg-emerald-950/40 border border-emerald-900/50'
                  : 'text-red-400 bg-red-950/40 border border-red-950/60'
              }`}
            >
              {displayMetrics.isPositive ? (
                <ArrowUpRight className="w-4 h-4" />
              ) : (
                <ArrowDownRight className="w-4 h-4" />
              )}
              <span>
                {displayMetrics.change >= 0 ? '+' : ''}
                {displayMetrics.change.toFixed(2)} ({displayMetrics.changePercent >= 0 ? '+' : ''}
                {displayMetrics.changePercent}%)
              </span>
            </div>

            {/* Hovered Time or Range info */}
            <span className="text-xs text-neutral-500 font-mono hidden sm:inline">
              {hoverIndex !== null && activePoint ? activePoint.label : activeRange === '1D' ? 'Today' : activeRange}
            </span>
          </div>
        </div>

        {/* Market Hours & Manual Reload Controls */}
        <div className="flex items-center gap-2 font-mono text-xs">
          {/* Market Status Pill */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] ${
              marketStatus.isOpen
                ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                : 'bg-neutral-900/80 border-neutral-800 text-neutral-400'
            }`}
            title={marketStatus.scheduleInfo}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                marketStatus.isOpen ? 'bg-emerald-400 animate-pulse' : 'bg-neutral-500'
              }`}
            />
            <span className="font-semibold">{marketStatus.statusText}</span>
            <span className="text-[10px] opacity-70 hidden md:inline">({marketStatus.exchange})</span>
          </div>

          {/* Manual Reload Button */}
          <button
            onClick={() => loadData(false, true)}
            disabled={loading}
            title={`Reload latest data (Auto-polls every 15s when ${marketStatus.exchange} is open)`}
            className="p-1.5 rounded-lg bg-neutral-900/80 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 transition-all flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-400' : 'text-neutral-400'}`} />
            <span className="text-[11px] hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Timeframe Selector Tabs (1D, 1M, YTD, 1Y, 5Y, MAX) */}
      <div className="flex items-center justify-between border-b border-neutral-800/60 pb-2 mb-2">
        <div className="flex items-center gap-1 bg-neutral-900/60 p-1 rounded-lg border border-neutral-800">
          {TIME_RANGES.map((rng) => {
            const isActive = activeRange === rng
            return (
              <button
                key={rng}
                onClick={() => setActiveRange(rng)}
                className={`px-3 py-1 rounded-md text-xs font-mono font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800/80'
                }`}
              >
                {rng}
              </button>
            )
          })}
        </div>

        {/* Live sync heartbeat notification */}
        <div className="text-[10px] text-neutral-500 font-mono hidden md:flex items-center gap-1">
          <Clock className="w-3 h-3 text-neutral-500" />
          <span>
            {marketStatus.isOpen ? 'Auto-syncing every 15s' : 'Market Closed'} • Updated{' '}
            {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
        </div>
      </div>

      {/* Interactive Google Finance SVG Area Chart */}
      <div className="relative flex-1 w-full min-h-[220px] max-h-[280px] flex items-center justify-center">
        {loading && !data ? (
          <div className="flex items-center gap-2 text-xs font-mono text-neutral-400">
            <RefreshCw className="w-4 h-4 animate-spin text-blue-400" />
            <span>Loading Google Finance chart...</span>
          </div>
        ) : chartCoordinates ? (
          <svg
            ref={chartSvgRef}
            viewBox={`0 0 ${chartCoordinates.width} ${chartCoordinates.height}`}
            className="w-full h-full overflow-visible cursor-crosshair"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <defs>
              <linearGradient id="gf-gradient-green" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="gf-gradient-red" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#ef4444" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Horizontal Previous Close Baseline (1D View) */}
            {activeRange === '1D' && chartCoordinates.prevCloseY !== null && (
              <g>
                <line
                  x1={chartCoordinates.padding.left}
                  y1={chartCoordinates.prevCloseY}
                  x2={chartCoordinates.width - chartCoordinates.padding.right}
                  y2={chartCoordinates.prevCloseY}
                  stroke="rgba(148, 163, 184, 0.4)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text
                  x={chartCoordinates.width - chartCoordinates.padding.right - 2}
                  y={chartCoordinates.prevCloseY - 4}
                  fill="rgba(148, 163, 184, 0.7)"
                  fontSize="9"
                  fontFamily="monospace"
                  textAnchor="end"
                >
                  Prev Close: {data?.currencySymbol}{data?.previousClose.toFixed(2)}
                </text>
              </g>
            )}

            {/* Area Gradient Fill */}
            <path d={chartCoordinates.areaD} fill={`url(#${fillColorId})`} />

            {/* Main Trend Line */}
            <path
              d={chartCoordinates.pathD}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Hover Guideline & Dot */}
            {hoverIndex !== null && chartCoordinates.coords[hoverIndex] && (
              <g>
                <line
                  x1={chartCoordinates.coords[hoverIndex].x}
                  y1={chartCoordinates.padding.top}
                  x2={chartCoordinates.coords[hoverIndex].x}
                  y2={chartCoordinates.height - chartCoordinates.padding.bottom}
                  stroke="rgba(148, 163, 184, 0.6)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={chartCoordinates.coords[hoverIndex].x}
                  cy={chartCoordinates.coords[hoverIndex].y}
                  r="5"
                  fill={strokeColor}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              </g>
            )}
          </svg>
        ) : null}
      </div>

      {/* Google Finance Key Statistics Strip */}
      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2.5 mt-2 border-t border-neutral-800/60 font-mono text-xs">
          <div className="flex flex-col">
            <span className="text-[10px] text-neutral-500 uppercase tracking-wider">Prev Close</span>
            <span className="font-semibold text-neutral-200">
              {data.currencySymbol}{data.previousClose.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-neutral-500 uppercase tracking-wider">Day Range</span>
            <span className="font-semibold text-neutral-200">
              {data.currencySymbol}{data.dayLow.toLocaleString()} - {data.currencySymbol}{data.dayHigh.toLocaleString()}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-neutral-500 uppercase tracking-wider">Year Range</span>
            <span className="font-semibold text-neutral-200">
              {data.currencySymbol}{data.yearLow.toLocaleString()} - {data.currencySymbol}{data.yearHigh.toLocaleString()}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-neutral-500 uppercase tracking-wider">Volume</span>
            <span className="font-semibold text-neutral-200">{data.volume}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-neutral-500 uppercase tracking-wider">Mkt Cap / PE</span>
            <span className="font-semibold text-neutral-200">
              {data.marketCap} ({data.peRatio}x)
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
