export interface SystemTelemetryData {
  cores: number[] // per-core loads in percent (0 - 100)
  memory: {
    totalGB: number
    usedGB: number
    freeGB: number
    percent: number
    swapTotalGB: number
    swapUsedGB: number
    swapPercent: number
  }
  loadAvg: [number, number, number]
  tasks: { total: number; running: number }
  uptimeSeconds: number
}

const isLocalHost = () =>
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === '::1')

/**
 * Fetch real-time hardware telemetry (CPU cores, RAM, Swap, load avg, tasks, uptime)
 * from the host OS via Node.js /proc virtual filesystem.
 */
export async function fetchSystemTelemetry(): Promise<SystemTelemetryData | null> {
  if (!isLocalHost()) {
    return null
  }
  try {
    const res = await fetch('/api/system/stats', { cache: 'no-store' })
    if (res.ok) {
      const data: SystemTelemetryData = await res.json()
      return data
    }
  } catch {
    // Silently fall back to client simulation when running in static mode
  }
  return null
}
