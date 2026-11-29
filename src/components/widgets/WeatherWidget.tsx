import React, { useState, useEffect, useRef } from 'react'
import {
  Sun,
  CloudSun,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudLightning,
  CloudFog,
  Wind,
  Droplets,
  MapPin,
  RefreshCw,
  ChevronDown,
  Search,
  Loader2,
  Globe2,
  CalendarDays,
} from 'lucide-react'
import { WidgetConfig } from '../../types/widget'
import {
  fetchWeatherData,
  WeatherData,
  getWeatherCondition,
  searchCities,
  POPULAR_CITIES,
  GeocodingResult,
  fetchCityWeatherBrief,
  CityWeatherBrief,
} from '../../services/weatherService'

interface WeatherWidgetProps {
  config: WidgetConfig
  onUpdateConfig?: (newConfig: Partial<WidgetConfig>) => void
}

const DEFAULT_SECONDARY_CITIES = [
  { name: 'Mumbai', latitude: 19.076, longitude: 72.8777 },
  { name: 'London', latitude: 51.5074, longitude: -0.1278 },
  { name: 'Tokyo', latitude: 35.6762, longitude: 139.6503 },
]

export const WeatherWidget: React.FC<WeatherWidgetProps> = ({ config, onUpdateConfig }) => {
  const [data, setData] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [showCityPicker, setShowCityPicker] = useState<boolean>(false)
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [searchResults, setSearchResults] = useState<GeocodingResult[]>([])
  const [isSearching, setIsSearching] = useState<boolean>(false)

  // Secondary cities weather state
  const [secondaryData, setSecondaryData] = useState<Record<string, CityWeatherBrief>>({})
  const [bottomView, setBottomView] = useState<'cities' | 'forecast'>('cities')

  const city = config.city || 'Pune'
  const lat = config.latitude ?? 18.5204
  const lon = config.longitude ?? 73.8567
  const isFahrenheit = config.unit === 'fahrenheit'
  const showSecondary = config.showSecondaryCities !== false
  const secondaryCities = config.secondaryCities || DEFAULT_SECONDARY_CITIES

  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const toDisplayTemp = (celsius: number) => {
    return isFahrenheit ? Math.round((celsius * 9) / 5 + 32) : celsius
  }
  const tempUnit = isFahrenheit ? '°F' : '°C'

  const loadWeather = async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchWeatherData(lat, lon)
      setData(result)
    } catch (err) {
      console.error('Weather error:', err)
      setError('Unable to load live weather')
    } finally {
      setLoading(false)
    }
  }

  // Load secondary cities weather
  const loadSecondaryCities = async () => {
    const results: Record<string, CityWeatherBrief> = {}
    await Promise.all(
      secondaryCities.slice(0, 3).map(async (c) => {
        try {
          const brief = await fetchCityWeatherBrief(c.name, c.latitude, c.longitude)
          results[c.name] = brief
        } catch (err) {
          console.warn(`Failed loading weather for ${c.name}:`, err)
        }
      })
    )
    setSecondaryData(results)
  }

  useEffect(() => {
    loadWeather()
    loadSecondaryCities()
    const interval = setInterval(() => {
      loadWeather()
      loadSecondaryCities()
    }, 15 * 60 * 1000) // 15 mins
    return () => clearInterval(interval)
  }, [lat, lon, JSON.stringify(secondaryCities)])

  // City Search Debounce in Quick Switcher
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([])
      setIsSearching(false)
      return
    }

    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current)
    setIsSearching(true)

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const results = await searchCities(searchQuery)
        setSearchResults(results)
      } catch (err) {
        console.error('Search error:', err)
      } finally {
        setIsSearching(false)
      }
    }, 300)

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current)
    }
  }, [searchQuery])

  const handleSelectCity = (c: GeocodingResult) => {
    if (onUpdateConfig) {
      onUpdateConfig({
        city: c.name,
        latitude: c.latitude,
        longitude: c.longitude,
      })
    }
    setShowCityPicker(false)
    setSearchQuery('')
    setSearchResults([])
  }

  const renderWeatherIcon = (iconName: string, className = 'w-5 h-5') => {
    switch (iconName) {
      case 'sun':
        return <Sun className={`${className} text-amber-400`} />
      case 'cloud-sun':
        return <CloudSun className={`${className} text-amber-300`} />
      case 'cloud':
        return <Cloud className={`${className} text-neutral-300`} />
      case 'cloud-rain':
        return <CloudRain className={`${className} text-blue-400`} />
      case 'cloud-snow':
        return <CloudSnow className={`${className} text-sky-200`} />
      case 'cloud-lightning':
        return <CloudLightning className={`${className} text-purple-400`} />
      case 'cloud-fog':
        return <CloudFog className={`${className} text-neutral-400`} />
      default:
        return <Sun className={`${className} text-amber-400`} />
    }
  }

  return (
    <div className="flex flex-col justify-between h-full p-2 select-none relative">
      {/* Top Header with Interactive City Switcher */}
      <div className="flex items-center justify-between text-xs text-neutral-500 font-mono">
        <div className="relative">
          <button
            onClick={() => setShowCityPicker(!showCityPicker)}
            className="flex items-center gap-1.5 uppercase tracking-wider text-neutral-300 font-semibold hover:text-white transition-colors bg-neutral-900/60 px-2 py-0.5 rounded-md border border-neutral-800"
          >
            <MapPin className="w-3.5 h-3.5 text-blue-400" />
            <span className="truncate max-w-[120px]">{city}</span>
            <ChevronDown className="w-3 h-3 text-neutral-500" />
          </button>

          {/* Quick City Search Popover */}
          {showCityPicker && (
            <div className="absolute top-full left-0 mt-1.5 w-64 bg-neutral-900 border border-neutral-800 rounded-lg shadow-2xl z-30 p-2 font-mono text-xs">
              <div className="relative flex items-center mb-2">
                <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search city (e.g. Pune)..."
                  autoFocus
                  className="w-full bg-neutral-800 border border-neutral-700 rounded pl-7 pr-7 py-1 text-white text-[11px] focus:outline-none focus:border-blue-500"
                />
                {isSearching && (
                  <Loader2 className="w-3 h-3 text-blue-400 absolute right-2 animate-spin" />
                )}
              </div>

              {/* Dynamic Results */}
              {searchResults.length > 0 && (
                <div className="max-h-36 overflow-y-auto mb-2 space-y-1 border-b border-neutral-800 pb-2">
                  <div className="text-[10px] text-neutral-500 uppercase">Search Results</div>
                  {searchResults.map((res) => (
                    <button
                      key={`${res.id}-${res.latitude}`}
                      onClick={() => handleSelectCity(res)}
                      className="w-full text-left px-2 py-1 rounded hover:bg-neutral-800 text-[11px] text-white flex items-center justify-between truncate"
                    >
                      <span className="font-semibold">{res.name}</span>
                      <span className="text-[10px] text-neutral-500 truncate max-w-[100px]">
                        {res.admin1 || res.country}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Quick Pick Cities */}
              <div className="text-[10px] text-neutral-500 uppercase mb-1">Popular Cities</div>
              <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto">
                {POPULAR_CITIES.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => handleSelectCity(c)}
                    className={`px-1.5 py-0.5 rounded text-[10px] border transition-colors ${
                      city === c.name
                        ? 'bg-blue-600 border-blue-500 text-white font-semibold'
                        : 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:bg-neutral-700'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          onClick={() => {
            loadWeather()
            loadSecondaryCities()
          }}
          title="Refresh weather"
          className="p-1 hover:text-neutral-200 transition-colors"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin text-blue-400' : 'text-neutral-500'}`} />
        </button>
      </div>

      {error ? (
        <div className="my-auto text-xs text-red-400 py-3">{error}</div>
      ) : data ? (
        <>
          {/* Main Temp & Condition */}
          <div className="my-auto py-1 flex items-center justify-between">
            <div>
              <div className="flex items-baseline gap-1 font-mono">
                <span className="text-4xl sm:text-5xl font-bold text-white tracking-tight">
                  {toDisplayTemp(data.current.temp)}
                </span>
                <span className="text-lg text-neutral-400 font-medium">{tempUnit}</span>
              </div>
              <div className="text-xs text-neutral-400 mt-1 flex items-center gap-1.5">
                {renderWeatherIcon(getWeatherCondition(data.current.weatherCode).icon, 'w-4 h-4')}
                <span className="font-medium text-neutral-200">{data.current.conditionText}</span>
                <span className="text-neutral-500 text-[11px]">
                  (Feels {toDisplayTemp(data.current.apparentTemp)}{tempUnit})
                </span>
              </div>
            </div>

            {/* Metrics */}
            <div className="flex flex-col gap-1.5 text-[11px] font-mono text-neutral-400 bg-neutral-900/60 p-2 rounded-lg border border-neutral-800">
              <div className="flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-blue-400" />
                <span>{data.current.humidity}% Humidity</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-teal-400" />
                <span>{data.current.windSpeed} km/h Wind</span>
              </div>
            </div>
          </div>

          {/* Bottom Sub-View: 3 Secondary Cities OR 4-Day Forecast with Toggle */}
          <div className="pt-2 border-t border-neutral-800/60">
            {/* View Switcher Bar */}
            <div className="flex items-center justify-between mb-1.5 text-[10px] font-mono text-neutral-500">
              <span className="uppercase tracking-wider">
                {bottomView === 'cities' ? 'Multi-City Weather' : '4-Day Forecast'}
              </span>
              <div className="flex items-center gap-1 bg-neutral-900/80 p-0.5 rounded border border-neutral-800">
                <button
                  onClick={() => setBottomView('cities')}
                  className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
                    bottomView === 'cities'
                      ? 'bg-neutral-800 text-blue-400 font-semibold'
                      : 'text-neutral-500 hover:text-neutral-300'
                  }`}
                >
                  <Globe2 className="w-2.5 h-2.5" /> 3 Cities
                </button>
                <button
                  onClick={() => setBottomView('forecast')}
                  className={`px-1.5 py-0.5 rounded transition-colors flex items-center gap-1 ${
                    bottomView === 'forecast'
                      ? 'bg-neutral-800 text-blue-400 font-semibold'
                      : 'text-neutral-500 hover:text-neutral-300'
                  }`}
                >
                  <CalendarDays className="w-2.5 h-2.5" /> 4D Forecast
                </button>
              </div>
            </div>

            {/* 3 Secondary Cities Weather Row */}
            {bottomView === 'cities' && showSecondary && (
              <div className="grid grid-cols-3 gap-1.5 text-center font-mono">
                {secondaryCities.slice(0, 3).map((secCity) => {
                  const cityData = secondaryData[secCity.name]
                  return (
                    <div
                      key={secCity.name}
                      className="p-1 rounded bg-neutral-900/40 border border-neutral-800/50 flex flex-col items-center"
                    >
                      <span className="text-[10px] text-neutral-400 uppercase tracking-wider truncate max-w-[80px]">
                        {secCity.name}
                      </span>
                      <div className="my-0.5">
                        {cityData
                          ? renderWeatherIcon(cityData.icon, 'w-3.5 h-3.5')
                          : <Sun className="w-3.5 h-3.5 text-neutral-600 animate-pulse" />}
                      </div>
                      <span className="text-[11px] font-bold text-neutral-200">
                        {cityData ? `${toDisplayTemp(cityData.temp)}°` : '--'}
                      </span>
                      <span className="text-[9px] text-neutral-500 truncate max-w-[70px]">
                        {cityData ? cityData.conditionText : 'Loading'}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}

            {/* 4-Day Forecast Grid */}
            {bottomView === 'forecast' && (
              <div className="grid grid-cols-4 gap-1.5 text-center font-mono">
                {data.daily.dates.slice(1, 5).map((dateStr, i) => {
                  const dayName = new Date(dateStr).toLocaleDateString(undefined, { weekday: 'short' })
                  const code = data.daily.weatherCodes[i + 1]
                  const cond = getWeatherCondition(code)
                  const max = toDisplayTemp(data.daily.maxTemps[i + 1])
                  const min = toDisplayTemp(data.daily.minTemps[i + 1])

                  return (
                    <div
                      key={dateStr}
                      className="p-1 rounded bg-neutral-900/40 border border-neutral-800/50 flex flex-col items-center"
                    >
                      <span className="text-[10px] text-neutral-400 uppercase">{dayName}</span>
                      <div className="my-0.5">{renderWeatherIcon(cond.icon, 'w-3.5 h-3.5')}</div>
                      <span className="text-[11px] font-bold text-neutral-200">{max}°</span>
                      <span className="text-[10px] text-neutral-500">{min}°</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="my-auto text-xs text-neutral-500 animate-pulse">Loading weather data...</div>
      )}
    </div>
  )
}
