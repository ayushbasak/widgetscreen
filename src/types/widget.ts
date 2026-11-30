export type WidgetType =
  | 'clock'
  | 'stock-chart'
  | 'stock-overview'
  | 'weather'
  | 'system'
  | 'calendar'
  | 'media-player'
  | 'quick-notes'
  | 'news'

export interface WidgetConfig {
  // News config
  newsCategory?: 'all' | 'local' | 'world' | 'tech' | 'business' | 'science'
  newsCountry?: string // e.g. 'IN', 'US', 'GB', 'DE', etc.
  newsAutoRotate?: boolean
  newsRotateInterval?: number // seconds, default 15
  // Clock config
  timeFormat?: '12h' | '24h'
  showSeconds?: boolean
  timezone?: string // e.g. 'America/New_York', 'Asia/Tokyo', 'local'
  timezoneLabel?: string
  showDate?: boolean
  showSecondaryClocks?: boolean
  secondaryTimezones?: string[] // e.g. ['Europe/London', 'Asia/Tokyo']

  // Stock Chart config
  symbol?: string
  interval?: '1' | '5' | '15' | '60' | 'D' | 'W'
  chartStyle?: '1' | '2' | '3'

  // Stock Overview config
  symbols?: string[]

  // Weather config
  city?: string
  latitude?: number
  longitude?: number
  unit?: 'celsius' | 'fahrenheit'
  showSecondaryCities?: boolean
  secondaryCities?: { name: string; latitude: number; longitude: number; country?: string }[]

  // System config
  showBattery?: boolean
  showPing?: boolean
  showFPS?: boolean
  showUptime?: boolean

  // Calendar config
  showTasks?: boolean

  // Media Player config
  soundType?: 'rain' | 'waves' | 'fireplace' | 'whitenoise' | 'lofi-ambient'
  spotifyEmbedUrl?: string

  // Quick notes config
  noteContent?: string
}

export interface WidgetItem {
  id: string
  type: WidgetType
  title: string
  colSpan: number // 1 to 12
  rowSpan?: number // 1 to 3
  config: WidgetConfig
}

export interface DashboardSettings {
  isEditMode: boolean
  columns: number
  showAmbientClockHeader: boolean
  enableDimOnIdle: boolean
}
