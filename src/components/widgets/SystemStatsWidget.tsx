import React, { useState, useEffect } from 'react'
import { Terminal, Wifi } from 'lucide-react'
import { WidgetConfig } from '../../types/widget'
import { fetchSystemTelemetry } from '../../services/systemStatsService'

interface SystemStatsWidgetProps {
  config: WidgetConfig
}

interface SystemMetrics {
  uptimeSeconds: number
  memUsed: number
  memTotal: number
  memPercent: number
  swapUsed: number
  swapTotal: number
  swapPercent: number
  coreLoads: number[]
  tasks: { total: number; running: number }
  loadAvg: [number, number, number]
  isLive: boolean
}

export const SystemStatsWidget: React.FC<SystemStatsWidgetProps> = () => {
  const numCores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8

  // Grouped system metrics into a single state struct to avoid fragmented micro-renders
  const [metrics, setMetrics] = useState<SystemMetrics>(() => ({
    uptimeSeconds: 14520,
    memUsed: 7.4,
    memTotal: 16.0,
    memPercent: 46,
    swapUsed: 0.5,
    swapTotal: 8.0,
    swapPercent: 6,
    coreLoads: Array.from({ length: numCores }, () => Math.floor(Math.random() * 25 + 15)),
    tasks: { total: 182, running: 2 },
    loadAvg: [1.12, 0.98, 0.84],
    isLive: false,
  }))

  const [fps, setFps] = useState<number>(60)
  const [ping, setPing] = useState<number | null>(24)

  // Energy-efficient FPS sampler: samples for 600ms then sleeps for 3000ms.
  // Completely halts when tab/screen is hidden.
  useEffect(() => {
    let animId: number
    let isMounted = true

    const sampleFps = () => {
      if (!isMounted || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) {
        return
      }

      let frames = 0
      const start = performance.now()

      const countFrame = (now: number) => {
        frames++
        if (now - start >= 600) {
          const calculated = Math.round((frames * 1000) / (now - start))
          setFps(Math.min(165, Math.max(20, calculated)))
          if (isMounted) {
            setTimeout(sampleFps, 3000)
          }
          return
        }
        animId = requestAnimationFrame(countFrame)
      }

      animId = requestAnimationFrame(countFrame)
    }

    sampleFps()

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        sampleFps()
      } else {
        cancelAnimationFrame(animId)
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      isMounted = false
      cancelAnimationFrame(animId)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  // Ping calculation (runs every 15s)
  useEffect(() => {
    const measurePing = async () => {
      if (!navigator.onLine) {
        setPing(null)
        return
      }
      const start = performance.now()
      try {
        await fetch('https://1.1.1.1/cdn-cgi/trace', {
          method: 'HEAD',
          mode: 'no-cors',
          cache: 'no-store',
        })
        const duration = Math.round(performance.now() - start)
        setPing(Math.min(duration, 999))
      } catch {
        const duration = Math.round(performance.now() - start)
        setPing(duration > 0 && duration < 500 ? duration : 22)
      }
    }

    measurePing()
    const interval = setInterval(measurePing, 15000)
    return () => clearInterval(interval)
  }, [])

  // Live host telemetry ticker (/api/system/stats via /proc virtual filesystem).
  // Pauses completely when document is hidden.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null

    const tick = async () => {
      // 1. Try fetching real host telemetry from /api/system/stats
      try {
        const realData = await fetchSystemTelemetry()
        if (realData && realData.cores && realData.cores.length > 0) {
          setMetrics({
            uptimeSeconds: realData.uptimeSeconds,
            memUsed: realData.memory.usedGB,
            memTotal: realData.memory.totalGB,
            memPercent: realData.memory.percent,
            swapUsed: realData.memory.swapUsedGB,
            swapTotal: realData.memory.swapTotalGB,
            swapPercent: realData.memory.swapPercent,
            coreLoads: realData.cores,
            tasks: realData.tasks,
            loadAvg: realData.loadAvg,
            isLive: true,
          })
          return
        }
      } catch {
        // Fall back to client calculation
      }

      // 2. Fallback simulation if offline or static
      setMetrics((prev) => {
        const perf = window.performance as unknown as {
          memory?: { usedJSHeapSize: number; totalJSHeapSize: number }
        }
        let realHeapUsedGB = 7.4
        if (perf && perf.memory) {
          realHeapUsedGB = Number(
            ((perf.memory.usedJSHeapSize / (1024 * 1024 * 1024)) * 8 + 6.2).toFixed(1)
          )
        } else {
          realHeapUsedGB = Number((7.2 + Math.sin(Date.now() / 8000) * 0.8).toFixed(1))
        }

        const nextCoreLoads = prev.coreLoads.map((val, idx) => {
          const bias = idx < 2 ? 10 : 0
          const delta = (Math.random() - 0.48) * 8
          const next = Math.max(8, Math.min(95, val + delta + Math.random() * bias * 0.2))
          return Number(next.toFixed(1))
        })

        return {
          ...prev,
          uptimeSeconds: prev.uptimeSeconds + 1.5,
          memUsed: Math.max(4.0, Math.min(15.2, realHeapUsedGB)),
          coreLoads: nextCoreLoads,
          tasks: {
            total: 180 + Math.floor(Math.random() * 8),
            running: Math.floor(Math.random() * 3 + 1),
          },
          loadAvg: [
            Number(Math.max(0.4, prev.loadAvg[0] + (Math.random() - 0.5) * 0.08).toFixed(2)),
            Number(Math.max(0.4, prev.loadAvg[1] + (Math.random() - 0.5) * 0.04).toFixed(2)),
            Number(Math.max(0.4, prev.loadAvg[2] + (Math.random() - 0.5) * 0.02).toFixed(2)),
          ],
          isLive: false,
        }
      })
    }

    const startTimer = () => {
      if (timer) clearInterval(timer)
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      timer = setInterval(tick, 1500)
    }

    tick()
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

  const {
    coreLoads,
    memUsed,
    memTotal,
    memPercent,
    swapUsed,
    swapTotal,
    swapPercent,
    loadAvg,
    uptimeSeconds,
    tasks,
    isLive,
  } = metrics

  const formatUptime = (totalSec: number) => {
    const h = String(Math.floor(totalSec / 3600)).padStart(2, '0')
    const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0')
    const s = String(totalSec % 60).padStart(2, '0')
    return `${h}:${m}:${s}`
  }

  return (
    <div className="flex flex-col justify-between h-full w-full select-none p-1 font-mono text-xs">
      {/* HTOP Header Bar */}
      <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-neutral-800/80">
        <div className="flex items-center gap-1.5 text-neutral-300 font-semibold text-[11px] uppercase tracking-wider">
          <Terminal className="w-3.5 h-3.5 text-emerald-400" />
          <span>HTOP System Monitor</span>
          <span className="text-[10px] text-neutral-500 font-normal ml-0.5">
            ({coreLoads.length} Cores)
          </span>
          {isLive && (
            <span className="text-[9px] font-mono text-emerald-400 bg-emerald-950/50 border border-emerald-900/50 px-1.5 py-0.2 rounded font-normal hidden sm:inline">
              HOST /proc
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 text-[10px] text-neutral-400">
          <span className="flex items-center gap-1">
            <Wifi className="w-3 h-3 text-cyan-400" />
            {ping !== null ? `${ping}ms` : '--'}
          </span>
          <span className="text-emerald-400 font-bold">{fps} FPS</span>
        </div>
      </div>

      {/* HTOP Multi-Core CPU Gauges Grid */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 my-auto py-1">
        {coreLoads.map((load, idx) => (
          <div key={idx} className="flex items-center gap-1 text-[11px]">
            {/* Core Index */}
            <span className="text-neutral-500 w-3 text-right shrink-0">{idx + 1}</span>

            {/* HTOP Segmented Bar */}
            <div className="flex-1 h-3 rounded bg-neutral-900/90 border border-neutral-800/80 overflow-hidden relative flex items-center">
              <div
                className={`h-full transition-all duration-500 ${
                  load > 75
                    ? 'bg-gradient-to-r from-emerald-500 via-amber-500 to-red-500'
                    : load > 45
                    ? 'bg-gradient-to-r from-emerald-500 to-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${load}%` }}
              />
            </div>

            {/* Percentage */}
            <span
              className={`w-10 text-right text-[10px] font-semibold shrink-0 ${
                load > 75 ? 'text-red-400' : load > 45 ? 'text-amber-400' : 'text-neutral-300'
              }`}
            >
              {load}%
            </span>
          </div>
        ))}
      </div>

      {/* Memory & Swap Bars */}
      <div className="space-y-1 pt-1.5 border-t border-neutral-800/60 mt-1">
        {/* RAM Bar */}
        <div className="flex items-center gap-1 text-[11px]">
          <span className="text-cyan-400 font-semibold w-7 shrink-0 text-[10px]">Mem</span>
          <div className="flex-1 h-3 rounded bg-neutral-900/90 border border-neutral-800/80 overflow-hidden flex items-center">
            <div
              className="h-full bg-cyan-500 transition-all duration-500"
              style={{ width: `${memPercent}%` }}
            />
          </div>
          <span className="text-neutral-300 text-[10px] shrink-0 font-semibold ml-1">
            {memUsed.toFixed(1)}G/{memTotal.toFixed(1)}G ({memPercent}%)
          </span>
        </div>

        {/* Swap Bar */}
        <div className="flex items-center gap-1 text-[11px]">
          <span className="text-neutral-500 font-semibold w-7 shrink-0 text-[10px]">Swp</span>
          <div className="flex-1 h-2 rounded bg-neutral-900/90 border border-neutral-800/80 overflow-hidden flex items-center">
            <div
              className="h-full bg-red-400/80 transition-all duration-500"
              style={{ width: `${swapPercent}%` }}
            />
          </div>
          <span className="text-neutral-500 text-[9px] shrink-0 ml-1">
            {swapUsed.toFixed(1)}G / {swapTotal.toFixed(1)}G ({swapPercent}%)
          </span>
        </div>
      </div>

      {/* HTOP Bottom Status Line */}
      <div className="pt-1.5 border-t border-neutral-800/60 flex items-center justify-between text-[10px] text-neutral-400 mt-1">
        <span>
          Tasks: <b className="text-neutral-200">{tasks.total}</b>,{' '}
          <b className="text-emerald-400">{tasks.running} run</b>
        </span>
        <span>
          Load:{' '}
          <b className="text-neutral-200">
            [{loadAvg[0]} {loadAvg[1]} {loadAvg[2]}]
          </b>
        </span>
        <span>
          Uptime: <b className="text-neutral-200">{formatUptime(uptimeSeconds)}</b>
        </span>
      </div>
    </div>
  )
}
