import React from 'react'
import {
  X,
  Clock,
  TrendingUp,
  Layers,
  CloudSun,
  Activity,
  Calendar,
  Music,
  FileText,
  Newspaper,
  Plus,
} from 'lucide-react'
import { WidgetType, WidgetItem } from '../types/widget'

interface WidgetDrawerProps {
  isOpen: boolean
  onClose: () => void
  onAddWidget: (widget: WidgetItem) => void
}

interface WidgetTemplate {
  type: WidgetType
  title: string
  description: string
  colSpan: number
  icon: React.FC<{ className?: string }>
  defaultConfig: Record<string, unknown>
}

const WIDGET_CATALOG: WidgetTemplate[] = [
  {
    type: 'clock',
    title: 'Clock & Time',
    description: 'Digital 12h/24h clock with seconds, date, and UTC indicator.',
    colSpan: 4,
    icon: Clock,
    defaultConfig: { timeFormat: '24h', showSeconds: true, showDate: true },
  },
  {
    type: 'stock-chart',
    title: 'Market Chart (Google Finance)',
    description: 'Real-time interactive stock & index chart powered by Google Finance.',
    colSpan: 8,
    icon: TrendingUp,
    defaultConfig: { symbol: 'NSE:KOTAKBANK' },
  },
  {
    type: 'stock-overview',
    title: 'Market Watchlist',
    description: 'Up to 6 live TradingView mini-chart cards with sparklines and day change %.',
    colSpan: 7,
    icon: Layers,
    defaultConfig: { symbols: ['NSE:NIFTY', 'BSE:SENSEX', 'NSE:RELIANCE', 'NASDAQ:NVDA', 'NASDAQ:AAPL', 'BINANCE:BTCUSDT'] },
  },
  {
    type: 'weather',
    title: 'Weather & Forecast',
    description: 'Live temperatures, conditions, and 4-day forecast via Open-Meteo.',
    colSpan: 4,
    icon: CloudSun,
    defaultConfig: { city: 'New York', latitude: 40.7128, longitude: -74.006, unit: 'celsius' },
  },
  {
    type: 'system',
    title: 'System Telemetry',
    description: 'Real-time display FPS, network ping, battery %, and CPU cores.',
    colSpan: 4,
    icon: Activity,
    defaultConfig: { showFPS: true, showPing: true, showBattery: true, showUptime: true },
  },
  {
    type: 'calendar',
    title: 'Calendar & Agenda',
    description: 'Monthly calendar grid with interactive daily task reminders.',
    colSpan: 4,
    icon: Calendar,
    defaultConfig: { showTasks: true },
  },
  {
    type: 'media-player',
    title: 'Media & Now Playing',
    description: 'Background YouTube/music controller with playback controls and ambient soundscapes.',
    colSpan: 5,
    icon: Music,
    defaultConfig: { soundType: 'rain' },
  },
  {
    type: 'quick-notes',
    title: 'Desk Scratchpad',
    description: 'Minimalist memo and scratchpad for quick monitor notes.',
    colSpan: 4,
    icon: FileText,
    defaultConfig: { noteContent: '' },
  },
  {
    type: 'news',
    title: 'Google News Card',
    description: 'Live top headlines from Google News across India, World, Tech, and Markets.',
    colSpan: 5,
    icon: Newspaper,
    defaultConfig: { newsCategory: 'all', newsAutoRotate: true, newsRotateInterval: 18 },
  },
]

export const WidgetDrawer: React.FC<WidgetDrawerProps> = ({ isOpen, onClose, onAddWidget }) => {
  if (!isOpen) return null

  const handleSelect = (template: WidgetTemplate) => {
    const newWidget: WidgetItem = {
      id: `${template.type}-${Date.now()}`,
      type: template.type,
      title: template.title,
      colSpan: template.colSpan,
      config: template.defaultConfig,
    }
    onAddWidget(newWidget)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-neutral-900 border border-neutral-800 rounded-xl shadow-2xl p-6 select-none animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
          <div className="flex items-center gap-2 text-white font-mono text-base font-semibold">
            <Plus className="w-5 h-5 text-emerald-400" />
            <span>Add Widget to Screen</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-4 max-h-[65vh] overflow-y-auto pr-1">
          {WIDGET_CATALOG.map((cat) => {
            const Icon = cat.icon
            return (
              <button
                key={cat.type}
                onClick={() => handleSelect(cat)}
                className="flex items-start gap-3 p-3.5 rounded-xl bg-neutral-950/70 border border-neutral-800/80 hover:border-emerald-500/50 hover:bg-neutral-800/50 text-left transition-all group"
              >
                <div className="p-2.5 rounded-lg bg-neutral-800/80 group-hover:bg-emerald-950/60 group-hover:text-emerald-400 text-neutral-300 transition-colors shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-semibold text-white group-hover:text-emerald-300">
                      {cat.title}
                    </span>
                    <span className="text-[10px] font-mono text-neutral-500 bg-neutral-900 px-1.5 py-0.5 rounded border border-neutral-800">
                      {cat.colSpan} cols
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        <div className="flex items-center justify-end pt-3 border-t border-neutral-800 font-mono text-xs text-neutral-500">
          Click any widget to place it onto your dashboard
        </div>
      </div>
    </div>
  )
}
