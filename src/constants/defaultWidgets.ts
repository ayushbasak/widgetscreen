import { WidgetItem } from '../types/widget'

export const DEFAULT_WIDGETS: WidgetItem[] = [
  {
    id: 'clock-main',
    type: 'clock',
    title: 'Clock & Time',
    colSpan: 4,
    rowSpan: 1,
    config: {
      timeFormat: '24h',
      showSeconds: true,
      showDate: true,
    },
  },
  {
    id: 'weather-main',
    type: 'weather',
    title: 'Weather & Forecast',
    colSpan: 4,
    rowSpan: 1,
    config: {
      city: 'New York',
      latitude: 40.7128,
      longitude: -74.006,
      unit: 'celsius',
    },
  },
  {
    id: 'system-stats',
    type: 'system',
    title: 'System Telemetry',
    colSpan: 4,
    rowSpan: 1,
    config: {
      showFPS: true,
      showPing: true,
      showBattery: true,
      showUptime: true,
    },
  },
  {
    id: 'stock-chart-main',
    type: 'stock-chart',
    title: 'Market Chart',
    colSpan: 8,
    rowSpan: 2,
    config: {
      symbol: 'NSE:KOTAKBANK',
      interval: 'D',
      chartStyle: '3',
    },
  },
  {
    id: 'calendar-main',
    type: 'calendar',
    title: 'Calendar & Agenda',
    colSpan: 4,
    rowSpan: 2,
    config: {
      showTasks: true,
    },
  },
  {
    id: 'stock-overview-main',
    type: 'stock-overview',
    title: 'Market Watchlist',
    colSpan: 7,
    rowSpan: 1,
    config: {
      symbols: ['NSE:KOTAKBANK', 'NSE:RELIANCE', 'NSE:NIFTY', 'BSE:SENSEX', 'NASDAQ:NVDA', 'BINANCE:BTCUSDT'],
    },
  },
  {
    id: 'media-player-main',
    type: 'media-player',
    title: 'Media & Now Playing',
    colSpan: 5,
    rowSpan: 1,
    config: {
      soundType: 'rain',
    },
  },
]
