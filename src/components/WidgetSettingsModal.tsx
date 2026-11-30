import React, { useState, useEffect, useRef } from 'react'
import { X, Sliders, Check, Search, MapPin, Loader2 } from 'lucide-react'
import { WidgetItem, WidgetConfig } from '../types/widget'
import { POPULAR_SYMBOLS, POPULAR_WATCHLIST_PRESETS, DEFAULT_WATCHLIST_SYMBOLS } from '../services/stockService'
import { POPULAR_TIMEZONES } from '../services/timezoneService'
import { searchCities, GeocodingResult } from '../services/weatherService'

const DEFAULT_SECONDARY_CITIES = [
  { name: 'Mumbai', latitude: 19.076, longitude: 72.8777, country: 'India' },
  { name: 'London', latitude: 51.5074, longitude: -0.1278, country: 'United Kingdom' },
  { name: 'Tokyo', latitude: 35.6762, longitude: 139.6503, country: 'Japan' },
]

interface CitySearchInputProps {
  label: string
  cityName: string
  placeholder?: string
  onSelect: (city: GeocodingResult) => void
}

const CitySearchInput: React.FC<CitySearchInputProps> = ({
  label,
  cityName,
  placeholder,
  onSelect,
}) => {
  const [query, setQuery] = useState(cityName)
  const [results, setResults] = useState<GeocodingResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setQuery(cityName)
  }, [cityName])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setQuery(val)
    if (!val || val.trim().length < 2) {
      setResults([])
      setShowDropdown(false)
      return
    }

    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    setIsSearching(true)

    timeoutRef.current = setTimeout(async () => {
      try {
        const res = await searchCities(val)
        setResults(res)
        setShowDropdown(true)
      } catch (err) {
        console.error('Error searching cities:', err)
      } finally {
        setIsSearching(false)
      }
    }, 250)
  }

  const handlePick = (item: GeocodingResult) => {
    onSelect(item)
    setQuery(item.name)
    setShowDropdown(false)
    setResults([])
  }

  return (
    <div className="relative">
      <label className="block text-neutral-400 mb-1 text-[11px] font-mono">{label}</label>
      <div className="relative flex items-center">
        <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={handleInputChange}
          onFocus={() => {
            if (results.length > 0) setShowDropdown(true)
          }}
          placeholder={placeholder || 'Search city...'}
          className="w-full bg-neutral-800 border border-neutral-700 rounded-lg pl-8 pr-7 py-1.5 text-white text-xs focus:outline-none focus:border-blue-500 font-mono transition-colors"
        />
        {isSearching && (
          <Loader2 className="w-3.5 h-3.5 text-blue-400 absolute right-2.5 animate-spin" />
        )}
      </div>

      {showDropdown && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-neutral-900 border border-neutral-700 rounded-lg shadow-2xl z-50 max-h-44 overflow-y-auto p-1 font-mono">
          {results.map((item) => (
            <button
              key={`${item.id}-${item.latitude}-${item.longitude}`}
              type="button"
              onClick={() => handlePick(item)}
              className="w-full text-left px-2.5 py-1.5 rounded-md hover:bg-neutral-800 text-xs text-white flex items-center justify-between transition-colors group"
            >
              <div className="flex items-center gap-1.5 truncate">
                <MapPin className="w-3 h-3 text-blue-400 shrink-0 group-hover:scale-110 transition-transform" />
                <span className="font-semibold text-white">{item.name}</span>
                <span className="text-[10px] text-neutral-500 truncate">
                  {item.admin1 ? `${item.admin1}, ` : ''}{item.country || ''}
                </span>
              </div>
              <span className="text-[10px] text-neutral-600 shrink-0 ml-2">Select</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

interface WidgetSettingsModalProps {
  widget: WidgetItem
  onClose: () => void
  onSave: (id: string, updatedConfig: Partial<WidgetConfig>, colSpan: number) => void
}

export const WidgetSettingsModal: React.FC<WidgetSettingsModalProps> = ({ widget, onClose, onSave }) => {
  const [config, setConfig] = useState<WidgetConfig>({ ...widget.config })
  const [colSpan, setColSpan] = useState<number>(widget.colSpan)

  const handleSave = () => {
    const finalConfig = { ...config }
    if (widget.type === 'stock-overview' && finalConfig.symbols) {
      finalConfig.symbols = finalConfig.symbols.map((s) => s.trim()).filter(Boolean)
    }
    onSave(widget.id, finalConfig, colSpan)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-xl shadow-2xl p-5 select-none animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
          <div className="flex items-center gap-2 text-white font-mono text-sm font-semibold">
            <Sliders className="w-4 h-4 text-blue-400" />
            <span>Configure: {widget.title}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-4 space-y-4 max-h-[70vh] overflow-y-auto text-xs font-mono pr-1">
          {/* Column Width */}
          <div>
            <label className="block text-neutral-400 mb-1.5 uppercase tracking-wider text-[11px]">
              Width (Grid Columns: 12 total)
            </label>
            <div className="grid grid-cols-5 gap-2">
              {[3, 4, 6, 8, 12].map((cols) => (
                <button
                  key={cols}
                  type="button"
                  onClick={() => setColSpan(cols)}
                  className={`py-1.5 rounded border text-center transition-all ${
                    colSpan === cols
                      ? 'bg-blue-600 border-blue-500 text-white font-bold'
                      : 'bg-neutral-800/80 border-neutral-700/60 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  {cols} cols
                </button>
              ))}
            </div>
          </div>

          {/* Clock Settings */}
          {widget.type === 'clock' && (
            <div className="space-y-3 pt-2 border-t border-neutral-800">
              <div>
                <label className="block text-neutral-400 mb-1">Timezone</label>
                <select
                  value={config.timezone || 'local'}
                  onChange={(e) => setConfig({ ...config, timezone: e.target.value })}
                  className="w-full bg-neutral-800 border border-neutral-700 rounded px-2.5 py-1.5 text-white"
                >
                  {POPULAR_TIMEZONES.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label} ({tz.region})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-neutral-300">Time Format</span>
                <select
                  value={config.timeFormat || '24h'}
                  onChange={(e) => setConfig({ ...config, timeFormat: e.target.value as '12h' | '24h' })}
                  className="bg-neutral-800 border border-neutral-700 rounded px-2.5 py-1 text-white"
                >
                  <option value="24h">24-Hour (15:30)</option>
                  <option value="12h">12-Hour (3:30 PM)</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-neutral-300">Show Seconds</span>
                <input
                  type="checkbox"
                  checked={config.showSeconds !== false}
                  onChange={(e) => setConfig({ ...config, showSeconds: e.target.checked })}
                  className="rounded bg-neutral-800 border-neutral-700 accent-blue-500 w-4 h-4"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-neutral-300">Show Date Banner</span>
                <input
                  type="checkbox"
                  checked={config.showDate !== false}
                  onChange={(e) => setConfig({ ...config, showDate: e.target.checked })}
                  className="rounded bg-neutral-800 border-neutral-700 accent-blue-500 w-4 h-4"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-neutral-300">Show Secondary World Clocks</span>
                <input
                  type="checkbox"
                  checked={config.showSecondaryClocks !== false}
                  onChange={(e) => setConfig({ ...config, showSecondaryClocks: e.target.checked })}
                  className="rounded bg-neutral-800 border-neutral-700 accent-blue-500 w-4 h-4"
                />
              </div>

              {config.showSecondaryClocks !== false && (
                <div className="space-y-2 pt-2 border-t border-neutral-800/60 pl-2 border-l-2 border-blue-500/40">
                  <div className="text-[11px] text-neutral-400 font-semibold uppercase tracking-wider">
                    Choose 3 World Clocks:
                  </div>
                  {[0, 1, 2].map((idx) => {
                    const currentSecTzs = config.secondaryTimezones || ['UTC', 'Europe/London', 'Asia/Tokyo']
                    const currentVal = currentSecTzs[idx] || (idx === 0 ? 'UTC' : idx === 1 ? 'Europe/London' : 'Asia/Tokyo')
                    return (
                      <div key={idx} className="flex items-center justify-between gap-2">
                        <span className="text-neutral-400 text-[11px] shrink-0">Clock #{idx + 1}</span>
                        <select
                          value={currentVal}
                          onChange={(e) => {
                            const updated = [...currentSecTzs]
                            updated[idx] = e.target.value
                            setConfig({ ...config, secondaryTimezones: updated })
                          }}
                          className="flex-1 bg-neutral-800 border border-neutral-700 rounded px-2 py-1 text-white text-[11px]"
                        >
                          {POPULAR_TIMEZONES.filter((tz) => tz.value !== 'local').map((tz) => (
                            <option key={tz.value} value={tz.value}>
                              {tz.city} ({tz.region})
                            </option>
                          ))}
                        </select>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Stock Chart Settings */}
          {widget.type === 'stock-chart' && (
            <div className="space-y-3 pt-2 border-t border-neutral-800">
              <div>
                <label className="block text-neutral-400 mb-1">Google Finance Stock / Index Symbol</label>
                <input
                  type="text"
                  value={config.symbol || 'NSE:KOTAKBANK'}
                  onChange={(e) => setConfig({ ...config, symbol: e.target.value.toUpperCase() })}
                  placeholder="e.g. NSE:KOTAKBANK, NSE:NIFTY, BSE:SENSEX, NASDAQ:NVDA"
                  className="w-full bg-neutral-800 border border-neutral-700 rounded px-2.5 py-1.5 text-white"
                />
              </div>

              <div>
                <span className="text-neutral-400 block mb-1.5">Quick Picks:</span>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_SYMBOLS.map((s) => (
                    <button
                      key={s.symbol}
                      type="button"
                      onClick={() => setConfig({ ...config, symbol: s.tvSymbol })}
                      className={`px-2 py-1 rounded text-[11px] border transition-colors ${
                        config.symbol === s.tvSymbol
                          ? 'bg-emerald-600 border-emerald-500 text-white'
                          : 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:bg-neutral-700'
                      }`}
                    >
                      {s.symbol}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Stock Overview (Generic Watchlist) Settings */}
          {widget.type === 'stock-overview' && (
            <div className="space-y-3 pt-2 border-t border-neutral-800">
              <div className="flex items-center justify-between">
                <label className="text-neutral-400 uppercase tracking-wider text-[11px]">
                  Add Up to 6 Stocks using &lt;EXCHANGE&gt;:&lt;STOCKNAME&gt;
                </label>
                <span className="text-[10px] text-neutral-500 font-mono">
                  {((config.symbols && config.symbols.length > 0 ? config.symbols : DEFAULT_WATCHLIST_SYMBOLS).slice(0, 6)).length}/6 Active
                </span>
              </div>

              {/* 6 Slot Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {Array.from({ length: 6 }).map((_, idx) => {
                  const currentSymbols = config.symbols && config.symbols.length > 0
                    ? config.symbols
                    : DEFAULT_WATCHLIST_SYMBOLS
                  const currentVal = currentSymbols[idx] || ''
                  return (
                    <div key={idx} className="flex items-center gap-1.5 bg-neutral-900/60 p-1 rounded border border-neutral-800">
                      <span className="w-4 text-neutral-500 text-[10px] font-mono shrink-0 pl-1">#{idx + 1}</span>
                      <input
                        type="text"
                        value={currentVal}
                        placeholder={`Slot ${idx + 1} (e.g. NSE:KOTAKBANK)`}
                        onChange={(e) => {
                          const updated = [...(config.symbols && config.symbols.length > 0 ? config.symbols : DEFAULT_WATCHLIST_SYMBOLS)]
                          updated[idx] = e.target.value.toUpperCase()
                          setConfig({ ...config, symbols: updated })
                        }}
                        className="flex-1 bg-transparent text-white text-[11px] font-mono focus:outline-none placeholder-neutral-600"
                      />
                      {currentVal && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...(config.symbols && config.symbols.length > 0 ? config.symbols : DEFAULT_WATCHLIST_SYMBOLS)]
                            updated.splice(idx, 1)
                            setConfig({ ...config, symbols: updated })
                          }}
                          className="p-0.5 text-neutral-500 hover:text-red-400 transition-colors"
                          title="Remove from slot"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Quick Pick Presets */}
              <div className="pt-2 border-t border-neutral-800/60 space-y-2">
                <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">
                  Quick Add Presets (Click to add to watchlist):
                </span>
                {POPULAR_WATCHLIST_PRESETS.map((grp) => (
                  <div key={grp.group} className="space-y-1">
                    <span className="text-[10px] text-neutral-500 font-semibold">{grp.group}</span>
                    <div className="flex flex-wrap gap-1">
                      {grp.items.map((item) => (
                        <button
                          key={item.symbol}
                          type="button"
                          onClick={() => {
                            const current = [...(config.symbols && config.symbols.length > 0 ? config.symbols : DEFAULT_WATCHLIST_SYMBOLS)]
                            if (current.includes(item.symbol)) return
                            if (current.length < 6) {
                              current.push(item.symbol)
                            } else {
                              current[5] = item.symbol
                            }
                            setConfig({ ...config, symbols: current })
                          }}
                          className="px-1.5 py-0.5 rounded text-[10px] bg-neutral-800 border border-neutral-700 text-neutral-300 hover:bg-neutral-700 hover:text-white transition-colors"
                          title={`Add ${item.symbol}`}
                        >
                          + {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Weather Settings */}
          {widget.type === 'weather' && (
            <div className="space-y-3 pt-2 border-t border-neutral-800">
              {/* Primary City Search Bar */}
              <CitySearchInput
                label="Primary City"
                cityName={config.city || 'Pune'}
                placeholder="Search primary city (e.g. Pune)..."
                onSelect={(chosen) => {
                  setConfig({
                    ...config,
                    city: chosen.name,
                    latitude: chosen.latitude,
                    longitude: chosen.longitude,
                  })
                }}
              />

              {/* 3 Additional City Search Bars */}
              <div className="space-y-2.5 pt-2 border-t border-neutral-800/60">
                <div className="text-[11px] text-neutral-400 font-semibold uppercase tracking-wider">
                  3 Additional Cities:
                </div>
                {[0, 1, 2].map((idx) => {
                  const currentSecCities = config.secondaryCities || DEFAULT_SECONDARY_CITIES
                  const currentCity = currentSecCities[idx] || DEFAULT_SECONDARY_CITIES[idx]
                  return (
                    <CitySearchInput
                      key={idx}
                      label={`City #${idx + 1}`}
                      cityName={currentCity?.name || ''}
                      placeholder={`Search city #${idx + 1} (e.g. ${idx === 0 ? 'Mumbai' : idx === 1 ? 'London' : 'Tokyo'})...`}
                      onSelect={(chosenCity) => {
                        const updated = [...(config.secondaryCities || DEFAULT_SECONDARY_CITIES)]
                        updated[idx] = {
                          name: chosenCity.name,
                          latitude: chosenCity.latitude,
                          longitude: chosenCity.longitude,
                          country: chosenCity.country,
                        }
                        setConfig({
                          ...config,
                          secondaryCities: updated,
                          showSecondaryCities: true,
                        })
                      }}
                    />
                  )
                })}
              </div>

              {/* Temperature Unit */}
              <div className="flex items-center justify-between pt-2 border-t border-neutral-800">
                <span className="text-neutral-300">Temperature Unit</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, unit: 'celsius' })}
                    className={`px-3 py-1 rounded border ${
                      config.unit !== 'fahrenheit'
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'bg-neutral-800 border-neutral-700 text-neutral-400'
                    }`}
                  >
                    °C
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, unit: 'fahrenheit' })}
                    className={`px-3 py-1 rounded border ${
                      config.unit === 'fahrenheit'
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'bg-neutral-800 border-neutral-700 text-neutral-400'
                    }`}
                  >
                    °F
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* News Card Settings */}
          {widget.type === 'news' && (
            <div className="space-y-3 pt-2 border-t border-neutral-800">
              <div className="flex items-center justify-between">
                <span className="text-neutral-300">Default Region / Country</span>
                <select
                  value={config.newsCountry || 'IN'}
                  onChange={(e) => setConfig({ ...config, newsCountry: e.target.value })}
                  className="bg-neutral-800 border border-neutral-700 rounded px-2.5 py-1 text-white text-xs"
                >
                  <option value="IN">🇮🇳 India</option>
                  <option value="US">🇺🇸 United States</option>
                  <option value="GB">🇬🇧 United Kingdom</option>
                  <option value="CA">🇨🇦 Canada</option>
                  <option value="AU">🇦🇺 Australia</option>
                  <option value="DE">🇩🇪 Germany</option>
                  <option value="FR">🇫🇷 France</option>
                  <option value="JP">🇯🇵 Japan</option>
                  <option value="SG">🇸🇬 Singapore</option>
                  <option value="AE">🇦🇪 UAE</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-neutral-300">Default Category</span>
                <select
                  value={config.newsCategory || 'all'}
                  onChange={(e) => setConfig({ ...config, newsCategory: e.target.value as any })}
                  className="bg-neutral-800 border border-neutral-700 rounded px-2.5 py-1 text-white text-xs"
                >
                  <option value="all">Top Mix (National & World)</option>
                  <option value="local">National / Regional</option>
                  <option value="world">World Headlines</option>
                  <option value="tech">Technology & AI</option>
                  <option value="business">Business & Markets</option>
                  <option value="science">Science & Space</option>
                </select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <span className="text-neutral-300 block">Auto-Rotate Pages</span>
                  <span className="text-[10px] text-neutral-500 block">
                    Automatically flip headline pages for ambient monitoring
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={config.newsAutoRotate !== false}
                  onChange={(e) => setConfig({ ...config, newsAutoRotate: e.target.checked })}
                  className="rounded bg-neutral-800 border-neutral-700 accent-blue-500 w-4 h-4 cursor-pointer"
                />
              </div>

              {config.newsAutoRotate !== false && (
                <div className="flex items-center justify-between pt-1">
                  <span className="text-neutral-300">Page Flip Interval</span>
                  <select
                    value={config.newsRotateInterval || 18}
                    onChange={(e) => setConfig({ ...config, newsRotateInterval: Number(e.target.value) })}
                    className="bg-neutral-800 border border-neutral-700 rounded px-2.5 py-1 text-white text-xs"
                  >
                    <option value={10}>10 Seconds</option>
                    <option value={15}>15 Seconds</option>
                    <option value={18}>18 Seconds</option>
                    <option value={30}>30 Seconds</option>
                    <option value={60}>60 Seconds</option>
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-800 font-mono text-xs">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold transition-colors shadow-glow-blue"
          >
            <Check className="w-3.5 h-3.5" /> Save Changes
          </button>
        </div>
      </div>
    </div>
  )
}
