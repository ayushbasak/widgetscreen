import React, { useState, useEffect } from 'react'
import { Clock, Globe, ChevronDown } from 'lucide-react'
import { WidgetConfig } from '../../types/widget'
import { getTimezoneParts, POPULAR_TIMEZONES } from '../../services/timezoneService'

interface ClockWidgetProps {
  config: WidgetConfig
  onUpdateConfig?: (newConfig: Partial<WidgetConfig>) => void
}

export const ClockWidget: React.FC<ClockWidgetProps> = ({ config, onUpdateConfig }) => {
  const [time, setTime] = useState<Date>(new Date())
  const [showTzPicker, setShowTzPicker] = useState<boolean>(false)

  // Visibility-aware clock ticker: halts ticking when screen/tab is hidden
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null

    const tick = () => setTime(new Date())

    const startTimer = () => {
      if (timer) clearInterval(timer)
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      timer = setInterval(tick, 1000)
    }

    startTimer()

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        tick()
        startTimer()
      } else if (timer) {
        clearInterval(timer)
        timer = null
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      if (timer) clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  const timezone = config.timezone || 'local'
  const is24h = config.timeFormat !== '12h'
  const showSeconds = config.showSeconds !== false
  const showDate = config.showDate !== false
  const showSecondary = config.showSecondaryClocks !== false
  const secondaryTimezones = config.secondaryTimezones || ['UTC', 'Europe/London', 'Asia/Tokyo']

  const currentTzInfo = getTimezoneParts(time, timezone)
  const hours = is24h ? currentTzInfo.hours24 : currentTzInfo.hours12
  const minutes = currentTzInfo.minutes
  const seconds = currentTzInfo.seconds
  const ampm = !is24h ? (currentTzInfo.isPM ? 'PM' : 'AM') : ''

  const handleSelectTimezone = (tzValue: string) => {
    if (onUpdateConfig) {
      onUpdateConfig({ timezone: tzValue })
    }
    setShowTzPicker(false)
  }

  return (
    <div className="flex flex-col justify-between h-full p-2 select-none relative">
      {/* Top Header with Timezone Selector */}
      <div className="flex items-center justify-between text-xs text-neutral-500 font-mono">
        <div className="relative">
          <button
            onClick={() => setShowTzPicker(!showTzPicker)}
            className="flex items-center gap-1.5 uppercase tracking-wider text-neutral-300 font-semibold hover:text-white transition-colors bg-neutral-900/60 px-2 py-0.5 rounded-md border border-neutral-800"
          >
            <Clock className="w-3.5 h-3.5 text-blue-400" />
            <span>{currentTzInfo.timezoneName}</span>
            <ChevronDown className="w-3 h-3 text-neutral-500" />
          </button>

          {/* Quick Timezone Dropdown Popover */}
          {showTzPicker && (
            <div className="absolute top-full left-0 mt-1.5 w-56 max-h-56 overflow-y-auto bg-neutral-900 border border-neutral-800 rounded-lg shadow-xl z-30 p-1 font-mono text-xs">
              <div className="px-2 py-1 text-[10px] text-neutral-500 uppercase tracking-wider border-b border-neutral-800">
                Select Timezone
              </div>
              {POPULAR_TIMEZONES.map((tz) => (
                <button
                  key={tz.value}
                  onClick={() => handleSelectTimezone(tz.value)}
                  className={`w-full text-left px-2 py-1.5 rounded transition-colors flex items-center justify-between text-[11px] ${
                    timezone === tz.value
                      ? 'bg-blue-600 text-white font-medium'
                      : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
                  }`}
                >
                  <span className="truncate">{tz.city}</span>
                  <span className="text-[10px] opacity-70 ml-2">{tz.region}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* UTC Offset Badge */}
        <span className="flex items-center gap-1 text-[11px] text-neutral-400 bg-neutral-900/80 px-2 py-0.5 rounded-full border border-neutral-800 font-mono">
          <Globe className="w-3 h-3 text-neutral-500" /> {currentTzInfo.offsetStr}
        </span>
      </div>

      {/* Main Clock Digital Display */}
      <div className="my-auto py-2">
        <div className="flex items-baseline gap-1 font-mono font-bold tracking-tight text-white">
          <span className="text-5xl sm:text-6xl text-white drop-shadow-md">
            {hours}:{minutes}
          </span>
          {showSeconds && (
            <span className="text-2xl sm:text-3xl text-neutral-500 font-normal">
              :{seconds}
            </span>
          )}
          {!is24h && (
            <span className="text-sm font-semibold ml-1.5 text-neutral-400 px-1.5 py-0.5 bg-neutral-800/80 rounded border border-neutral-700/50">
              {ampm}
            </span>
          )}
        </div>

        {showDate && (
          <div className="text-neutral-400 text-sm font-medium mt-2 flex items-center gap-2 font-sans">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500/80 animate-pulse" />
            <span>{currentTzInfo.dateStr}</span>
          </div>
        )}
      </div>

      {/* Secondary World Clocks Bar */}
      {showSecondary && (
        <div className="pt-2 border-t border-neutral-800/60 grid grid-cols-3 gap-1.5 text-center font-mono">
          {secondaryTimezones.slice(0, 3).map((secTz) => {
            const secInfo = getTimezoneParts(time, secTz)
            const secHours = is24h ? secInfo.hours24 : secInfo.hours12
            return (
              <div
                key={secTz}
                className="p-1 rounded bg-neutral-900/40 border border-neutral-800/50 flex flex-col items-center"
              >
                <span className="text-[10px] text-neutral-500 uppercase tracking-wider truncate max-w-[80px]">
                  {secInfo.timezoneName}
                </span>
                <span className="text-xs font-bold text-neutral-200 mt-0.5">
                  {secHours}:{secInfo.minutes}
                  {!is24h && (
                    <span className="text-[9px] font-normal text-neutral-400 ml-0.5">
                      {secInfo.isPM ? 'P' : 'A'}
                    </span>
                  )}
                </span>
                <span className="text-[9px] text-neutral-500">{secInfo.offsetStr}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
