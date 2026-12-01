export interface SystemMediaPlayer {
  id: string
  appName: string
  status: 'Playing' | 'Paused' | 'Stopped'
  title: string
  artist: string
  album?: string
  artUrl?: string
  position?: number // in seconds
  duration?: number // in seconds
  volume?: number // 0.0 to 1.0
}

export interface SystemMediaData {
  hasMedia: boolean
  activePlayer: SystemMediaPlayer | null
  systemVolume: number
  allPlayers: SystemMediaPlayer[]
  error?: string
}

const isLocalHost = () =>
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === '::1')

/**
 * Fetch currently playing system media across Brave, Chrome, Spotify, VLC, etc. via MPRIS2
 */
export async function fetchSystemMediaStatus(): Promise<SystemMediaData> {
  if (isLocalHost()) {
    try {
      const res = await fetch('/api/media', { cache: 'no-store' })
      if (res.ok) {
        const data: SystemMediaData = await res.json()
        return data
      }
    } catch (err) {
      // Graceful fallback when running in static mode
    }
  }

  return {
    hasMedia: false,
    activePlayer: null,
    systemVolume: 0.75,
    allPlayers: [],
  }
}

/**
 * Dispatch playback action to the system media player (playpause, next, previous, play, pause)
 */
export async function sendSystemMediaAction(
  action: 'playpause' | 'play' | 'pause' | 'next' | 'previous',
  playerId?: string
): Promise<boolean> {
  try {
    const res = await fetch('/api/media/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, player: playerId || 'active' }),
    })
    return res.ok
  } catch (err) {
    console.warn('Failed to send media action:', err)
    return false
  }
}

/**
 * Adjust playback volume for the active media player and system audio sink
 */
export async function setSystemMediaVolume(
  volume: number,
  playerId?: string
): Promise<boolean> {
  try {
    const res = await fetch('/api/media/volume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ volume, player: playerId || 'active' }),
    })
    return res.ok
  } catch (err) {
    console.warn('Failed to set media volume:', err)
    return false
  }
}

/**
 * Helper to format seconds to mm:ss
 */
export function formatTime(seconds?: number): string {
  if (seconds == null || isNaN(seconds) || seconds <= 0) return '00:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s < 10 ? '0' : ''}${s}`
}
