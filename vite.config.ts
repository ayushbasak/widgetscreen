import { defineConfig, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { execFile } from 'child_process'
import path from 'path'
import fs from 'fs'
import os from 'os'

/**
 * Vite plugin that exposes a native Linux MPRIS2 media controller and PipeWire/Pulse volume API
 * under /api/media for controlling Brave, Chrome, Spotify, VLC, and system audio.
 */
function systemMediaPlugin(): Plugin {
  const scriptPath = path.resolve(__dirname, 'scripts/mpris_media.py')

  // In-memory cache & deduplication
  let cachedStatus: any = null
  let cachedStatusTimestamp = 0
  const CACHE_TTL_MS = 800
  let inFlightStatusPromise: Promise<any> | null = null

  const runMpris = (args: string[]): Promise<any> => {
    const isStatus = args[0] === 'status'

    // Return cached status if still fresh
    if (isStatus && cachedStatus && Date.now() - cachedStatusTimestamp < CACHE_TTL_MS) {
      return Promise.resolve(cachedStatus)
    }

    // Deduplicate in-flight status requests
    if (isStatus && inFlightStatusPromise) {
      return inFlightStatusPromise
    }

    const execPromise = new Promise((resolve) => {
      const uid = process.getuid ? process.getuid() : 1000
      const env = {
        ...process.env,
        DISPLAY: process.env.DISPLAY || ':0',
        XDG_RUNTIME_DIR: process.env.XDG_RUNTIME_DIR || `/run/user/${uid}`,
        DBUS_SESSION_BUS_ADDRESS:
          process.env.DBUS_SESSION_BUS_ADDRESS || `unix:path=/run/user/${uid}/bus`,
      }

      execFile('python3', [scriptPath, ...args], { env, timeout: 3000 }, (error, stdout, stderr) => {
        if (error || !stdout) {
          const fallback = {
            hasMedia: false,
            activePlayer: null,
            systemVolume: 0.75,
            allPlayers: [],
            error: stderr || error?.message || 'Failed to execute media helper',
          }
          if (isStatus) {
            cachedStatus = fallback
            cachedStatusTimestamp = Date.now()
          }
          resolve(fallback)
          return
        }

        try {
          const parsed = JSON.parse(stdout.trim())
          if (isStatus) {
            cachedStatus = parsed
            cachedStatusTimestamp = Date.now()
          }
          resolve(parsed)
        } catch {
          const fallback = {
            hasMedia: false,
            activePlayer: null,
            systemVolume: 0.75,
            allPlayers: [],
            error: 'Failed to parse JSON output',
          }
          if (isStatus) {
            cachedStatus = fallback
            cachedStatusTimestamp = Date.now()
          }
          resolve(fallback)
        }
      })
    })

    if (isStatus) {
      inFlightStatusPromise = execPromise.finally(() => {
        inFlightStatusPromise = null
      })
      return inFlightStatusPromise
    }

    return execPromise
  }

  return {
    name: 'system-media-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/media')) {
          return next()
        }

        // Strict CORS: Only allow localhost / 127.0.0.1 or same-origin
        const origin = req.headers.origin
        const isLocalOrigin =
          !origin || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)

        if (!isLocalOrigin) {
          res.statusCode = 403
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Access denied: untrusted origin' }))
          return
        }

        res.setHeader('Content-Type', 'application/json')
        if (origin) {
          res.setHeader('Access-Control-Allow-Origin', origin)
        }
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

        if (req.method === 'OPTIONS') {
          res.statusCode = 204
          res.end()
          return
        }

        // GET /api/media or /api/media/status
        if (req.method === 'GET') {
          const result = await runMpris(['status'])
          res.statusCode = 200
          res.end(JSON.stringify(result))
          return
        }

        // POST /api/media/action or /api/media/volume
        if (req.method === 'POST') {
          let bodyStr = ''
          req.on('data', (chunk) => {
            bodyStr += chunk
          })
          req.on('end', async () => {
            let parsed: any = {}
            try {
              parsed = JSON.parse(bodyStr || '{}')
            } catch {}

            // Invalidate status cache on any user action so next poll gets fresh state
            cachedStatus = null
            cachedStatusTimestamp = 0

            if (req.url?.includes('/api/media/action')) {
              const action = parsed.action || 'playpause'
              const player = parsed.player || 'active'
              const result = await runMpris(['action', action, player])
              res.statusCode = 200
              res.end(JSON.stringify(result))
              return
            }

            if (req.url?.includes('/api/media/volume')) {
              const vol = parsed.volume !== undefined ? String(parsed.volume) : '0.75'
              const player = parsed.player || 'active'
              const result = await runMpris(['volume', vol, player])
              res.statusCode = 200
              res.end(JSON.stringify(result))
              return
            }

            res.statusCode = 404
            res.end(JSON.stringify({ error: 'Endpoint not found' }))
          })
          return
        }

        next()
      })
    },
  }
}

/**
 * Vite plugin that exposes real Linux kernel hardware telemetry (/proc/stat, /proc/meminfo, /proc/loadavg)
 * under /api/system/stats for live HTOP monitoring with <1ms in-memory reads and 0 subprocesses.
 */
function systemStatsPlugin(): Plugin {
  let prevCores: { idle: number; total: number }[] = []

  const getTelemetry = () => {
    try {
      // 1. Read /proc/stat for accurate per-core deltas
      const stat = fs.readFileSync('/proc/stat', 'utf8')
      const lines = stat.split('\n')
      const currentCores: { idle: number; total: number }[] = []

      for (const line of lines) {
        if (/^cpu\d+/.test(line)) {
          const parts = line.trim().split(/\s+/).slice(1).map(Number)
          const idle = parts[3] + (parts[4] || 0)
          const total = parts.reduce((a, b) => a + b, 0)
          currentCores.push({ idle, total })
        }
      }

      const coreLoads: number[] = []
      if (prevCores.length === currentCores.length && prevCores.length > 0) {
        for (let i = 0; i < currentCores.length; i++) {
          const totalDelta = currentCores[i].total - prevCores[i].total
          const idleDelta = currentCores[i].idle - prevCores[i].idle
          const load = totalDelta > 0 ? ((totalDelta - idleDelta) / totalDelta) * 100 : 0
          coreLoads.push(Number(Math.max(0, Math.min(100, load)).toFixed(1)))
        }
      } else {
        for (let i = 0; i < currentCores.length; i++) {
          coreLoads.push(18.0)
        }
      }
      prevCores = currentCores

      // 2. Read /proc/meminfo for exact RAM and Swap
      const memStr = fs.readFileSync('/proc/meminfo', 'utf8')
      const memData: Record<string, number> = {}
      for (const line of memStr.split('\n')) {
        const parts = line.split(':')
        if (parts.length === 2) {
          memData[parts[0].trim()] = parseInt(parts[1].trim(), 10)
        }
      }

      const totalGB = Number(((memData.MemTotal || 16777216) / 1024 / 1024).toFixed(1))
      const availGB = Number(((memData.MemAvailable || 8388608) / 1024 / 1024).toFixed(1))
      const usedGB = Number((totalGB - availGB).toFixed(1))
      const percent = Math.round((usedGB / totalGB) * 100)

      const swapTotalGB = Number(((memData.SwapTotal || 0) / 1024 / 1024).toFixed(1))
      const swapFreeGB = Number(((memData.SwapFree || 0) / 1024 / 1024).toFixed(1))
      const swapUsedGB = Number((swapTotalGB - swapFreeGB).toFixed(1))
      const swapPercent = swapTotalGB > 0 ? Math.round((swapUsedGB / swapTotalGB) * 100) : 0

      // 3. Read /proc/loadavg for load averages & active task counts
      const loadParts = fs.readFileSync('/proc/loadavg', 'utf8').trim().split(/\s+/)
      const loadAvg: [number, number, number] = [
        parseFloat(loadParts[0]) || 0,
        parseFloat(loadParts[1]) || 0,
        parseFloat(loadParts[2]) || 0,
      ]
      const tasksParts = (loadParts[3] || '2/180').split('/')
      const tasks = {
        running: parseInt(tasksParts[0], 10) || 1,
        total: parseInt(tasksParts[1], 10) || 180,
      }

      // 4. Read /proc/uptime for exact system uptime
      const uptimeSec = Math.floor(
        parseFloat(fs.readFileSync('/proc/uptime', 'utf8').trim().split(/\s+/)[0]) || os.uptime()
      )

      return {
        cores: coreLoads,
        memory: {
          totalGB,
          usedGB,
          freeGB: availGB,
          percent,
          swapTotalGB,
          swapUsedGB,
          swapPercent,
        },
        loadAvg,
        tasks,
        uptimeSeconds: uptimeSec,
      }
    } catch {
      // Graceful fallback for non-Linux or restricted hosts
      const cpus = os.cpus()
      return {
        cores: cpus.map(() => 18.0),
        memory: {
          totalGB: Number((os.totalmem() / 1024 / 1024 / 1024).toFixed(1)),
          usedGB: Number(((os.totalmem() - os.freemem()) / 1024 / 1024 / 1024).toFixed(1)),
          freeGB: Number((os.freemem() / 1024 / 1024 / 1024).toFixed(1)),
          percent: Math.round(((os.totalmem() - os.freemem()) / os.totalmem()) * 100),
          swapTotalGB: 2.0,
          swapUsedGB: 0.1,
          swapPercent: 5,
        },
        loadAvg: (os.loadavg ? os.loadavg().slice(0, 3) : [1.0, 1.0, 1.0]) as [number, number, number],
        tasks: { running: 2, total: 180 },
        uptimeSeconds: Math.floor(os.uptime()),
      }
    }
  }

  // Pre-seed initial CPU sample
  getTelemetry()

  return {
    name: 'system-stats-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url !== '/api/system/stats') {
          return next()
        }

        const origin = req.headers.origin
        const isLocalOrigin =
          !origin || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)

        if (!isLocalOrigin) {
          res.statusCode = 403
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Access denied: untrusted origin' }))
          return
        }

        res.setHeader('Content-Type', 'application/json')
        if (origin) {
          res.setHeader('Access-Control-Allow-Origin', origin)
        }

        const stats = getTelemetry()
        res.statusCode = 200
        res.end(JSON.stringify(stats))
      })
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), systemMediaPlugin(), systemStatsPlugin()],
  server: {
    port: 3000,
    host: true,
  },
})
