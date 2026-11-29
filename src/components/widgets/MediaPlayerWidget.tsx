import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  CloudRain,
  Waves,
  Flame,
  Radio,
  Music,
  Headphones,
  Laptop,
  Globe,
  RadioTower,
} from 'lucide-react'
import { WidgetConfig } from '../../types/widget'
import { audioEngine, SoundType } from '../../services/audioService'
import {
  fetchSystemMediaStatus,
  sendSystemMediaAction,
  setSystemMediaVolume,
  formatTime,
  SystemMediaData,
  SystemMediaPlayer,
} from '../../services/systemMediaService'

interface MediaPlayerWidgetProps {
  config: WidgetConfig
  onUpdateConfig?: (newConfig: Partial<WidgetConfig>) => void
}

const SOUNDS: { id: SoundType; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'rain', label: 'Rainfall', icon: CloudRain },
  { id: 'waves', label: 'Tides', icon: Waves },
  { id: 'fireplace', label: 'Fireplace', icon: Flame },
  { id: 'lofi-ambient', label: 'Lo-Fi', icon: Music },
  { id: 'whitenoise', label: 'Noise', icon: Radio },
]

export const MediaPlayerWidget: React.FC<MediaPlayerWidgetProps> = ({ config }) => {
  const [activeTab, setActiveTab] = useState<'now-playing' | 'soundscapes'>('now-playing')

  // Real System Media State (MPRIS2 / Brave / YouTube / Spotify)
  const [mediaData, setMediaData] = useState<SystemMediaData>({
    hasMedia: false,
    activePlayer: null,
    systemVolume: 0.75,
    allPlayers: [],
  })
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('active')
  const [isUpdatingAction, setIsUpdatingAction] = useState<boolean>(false)

  // Track progress extrapolation between poll ticks
  const [localElapsed, setLocalElapsed] = useState<number>(0)

  // Master / Playback Volume
  const [volume, setVolume] = useState<number>(0.75)
  const [isMuted, setIsMuted] = useState<boolean>(false)
  const prevVolRef = useRef<number>(0.75)

  // Soundscapes Synth State
  const [isSynthPlaying, setIsSynthPlaying] = useState<boolean>(audioEngine.getIsPlaying())
  const [currentSound, setCurrentSound] = useState<SoundType>(
    config.soundType || audioEngine.getCurrentType()
  )
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Active Player Reference
  const activePlayer: SystemMediaPlayer | null =
    (selectedPlayerId !== 'active'
      ? mediaData.allPlayers.find((p) => p.id === selectedPlayerId)
      : null) ||
    mediaData.activePlayer ||
    null

  const isPlayingMedia = activePlayer?.status === 'Playing'

  // Poll system media every 1.5 seconds
  const refreshMediaStatus = useCallback(async () => {
    try {
      const data = await fetchSystemMediaStatus()
      setMediaData(data)

      // Sync volume from system / active player if not currently dragging
      if (data.activePlayer?.volume != null) {
        setVolume(data.activePlayer.volume)
      } else if (data.systemVolume != null) {
        setVolume(data.systemVolume)
      }

      if (data.activePlayer?.position != null) {
        setLocalElapsed(data.activePlayer.position)
      }
    } catch (e) {
      // Ignored in quiet mode
    }
  }, [])

  // Adaptive Polling: 1500ms when playing, 6000ms when idle/paused.
  // Pauses completely when on Soundscapes tab or when document is hidden.
  useEffect(() => {
    if (activeTab !== 'now-playing') return

    refreshMediaStatus()

    let timer: ReturnType<typeof setInterval> | null = null

    const schedulePoll = () => {
      if (timer) clearInterval(timer)
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return

      const intervalMs = isPlayingMedia ? 1500 : 6000
      timer = setInterval(refreshMediaStatus, intervalMs)
    }

    schedulePoll()

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshMediaStatus()
        schedulePoll()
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
  }, [activeTab, isPlayingMedia, refreshMediaStatus])

  // Extrapolate position locally while playing
  useEffect(() => {
    if (!isPlayingMedia) return
    const interval = setInterval(() => {
      setLocalElapsed((prev) => {
        if (activePlayer?.duration && prev >= activePlayer.duration) {
          return prev
        }
        return prev + 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [isPlayingMedia, activePlayer?.duration])

  // Media Control Handlers
  const handleTogglePlay = async () => {
    if (!activePlayer) return
    setIsUpdatingAction(true)
    const nextStatus = isPlayingMedia ? 'Paused' : 'Playing'

    // Optimistic UI update
    setMediaData((prev) => ({
      ...prev,
      activePlayer: prev.activePlayer
        ? { ...prev.activePlayer, status: nextStatus }
        : null,
    }))

    await sendSystemMediaAction('playpause', activePlayer.id)
    setIsUpdatingAction(false)
    setTimeout(refreshMediaStatus, 300)
  }

  const handleNext = async () => {
    if (!activePlayer) return
    setIsUpdatingAction(true)
    await sendSystemMediaAction('next', activePlayer.id)
    setIsUpdatingAction(false)
    setTimeout(refreshMediaStatus, 400)
  }

  const handlePrevious = async () => {
    if (!activePlayer) return
    setIsUpdatingAction(true)
    await sendSystemMediaAction('previous', activePlayer.id)
    setIsUpdatingAction(false)
    setTimeout(refreshMediaStatus, 400)
  }

  // Volume Slider Handler
  const handleVolumeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value)
    setVolume(val)
    setIsMuted(val === 0)
    audioEngine.setVolume(val)
    await setSystemMediaVolume(val, activePlayer?.id)
  }

  const handleToggleMute = async () => {
    if (isMuted || volume === 0) {
      const restored = prevVolRef.current > 0 ? prevVolRef.current : 0.75
      setVolume(restored)
      setIsMuted(false)
      audioEngine.setVolume(restored)
      await setSystemMediaVolume(restored, activePlayer?.id)
    } else {
      prevVolRef.current = volume
      setVolume(0)
      setIsMuted(true)
      audioEngine.setVolume(0)
      await setSystemMediaVolume(0, activePlayer?.id)
    }
  }

  // Soundscape Synth Controls
  const handleToggleSynth = () => {
    const playing = audioEngine.togglePlay(currentSound)
    setIsSynthPlaying(playing)
  }

  const handleSelectSound = (type: SoundType) => {
    setCurrentSound(type)
    if (isSynthPlaying) {
      audioEngine.play(type)
    }
  }

  // Frequency Visualizer Canvas (only loops when synth is actively playing)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const bufferLength = 28
    const dataArray = new Uint8Array(bufferLength)

    const renderBars = (isLive: boolean) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const barWidth = canvas.width / bufferLength - 1.5

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = Math.max(3, (dataArray[i] / 255) * canvas.height * 0.9)
        const x = i * (barWidth + 1.5)
        const y = canvas.height - barHeight

        const grad = ctx.createLinearGradient(0, canvas.height, 0, 0)
        grad.addColorStop(0, '#059669')
        grad.addColorStop(1, '#10b981')

        ctx.fillStyle = isLive
          ? grad
          : document.documentElement.classList.contains('light')
          ? 'rgba(15, 23, 42, 0.12)'
          : 'rgba(255, 255, 255, 0.15)'
        ctx.beginPath()
        ctx.roundRect(x, y, Math.max(1, barWidth), barHeight, [2, 2, 0, 0])
        ctx.fill()
      }
    }

    if (!isSynthPlaying) {
      // Paint resting bars once, zero continuous RAF loop
      for (let i = 0; i < bufferLength; i++) {
        dataArray[i] = 16
      }
      renderBars(false)
      return
    }

    let animId: number
    const draw = () => {
      animId = requestAnimationFrame(draw)
      const analyser = audioEngine.getAnalyser()
      if (analyser) analyser.getByteFrequencyData(dataArray)
      renderBars(true)
    }

    draw()
    return () => cancelAnimationFrame(animId)
  }, [isSynthPlaying, activeTab])

  // Progress Calculation
  const duration = activePlayer?.duration || 0
  const progressPercent =
    duration > 0 ? Math.min(100, Math.max(0, (localElapsed / duration) * 100)) : 0

  return (
    <div className="flex flex-col justify-between h-full w-full select-none p-1 font-mono">
      {/* Top Header & Tab Switcher */}
      <div className="flex items-center justify-between pb-2 mb-1 border-b border-neutral-800/80 text-xs">
        <div className="flex items-center gap-1.5 font-semibold text-neutral-300">
          <Headphones className="w-3.5 h-3.5 text-emerald-400" />
          <span>Media & Now Playing</span>
        </div>

        {/* Tab Switcher Pills */}
        <div className="flex items-center gap-1 bg-neutral-900/80 p-0.5 rounded-lg border border-neutral-800 text-[10px]">
          <button
            onClick={() => setActiveTab('now-playing')}
            className={`px-2 py-0.5 rounded transition-colors flex items-center gap-1 ${
              activeTab === 'now-playing'
                ? 'bg-neutral-800 text-white font-semibold shadow-sm'
                : 'text-neutral-500 hover:text-neutral-300'
            }`}
          >
            <Music className="w-3 h-3" /> Now Playing
          </button>
          <button
            onClick={() => setActiveTab('soundscapes')}
            className={`px-2 py-0.5 rounded transition-colors flex items-center gap-1 ${
              activeTab === 'soundscapes'
                ? 'bg-neutral-800 text-white font-semibold shadow-sm'
                : 'text-neutral-500 hover:text-neutral-300'
            }`}
          >
            <CloudRain className="w-3 h-3" /> Soundscapes
          </button>
        </div>
      </div>

      {/* Tab 1: Live System Now Playing Media */}
      {activeTab === 'now-playing' && (
        <div className="flex-1 flex flex-col justify-between my-auto py-1 space-y-2">
          {activePlayer ? (
            <>
              {/* Track Details & Thumbnail */}
              <div className="flex items-center gap-3">
                {/* Artwork Thumbnail */}
                <div className="relative w-12 h-12 rounded-lg overflow-hidden border border-neutral-800 shrink-0 bg-neutral-900 flex items-center justify-center shadow-md">
                  {activePlayer.artUrl ? (
                    <img
                      src={activePlayer.artUrl}
                      alt={activePlayer.title}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover transition-transform duration-500 ${
                        isPlayingMedia ? 'scale-105' : 'scale-100 opacity-75'
                      }`}
                      onError={(e) => {
                        // Hide broken image and fallback to icon
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : (
                    <Music className="w-6 h-6 text-emerald-400/80" />
                  )}
                  {isPlayingMedia && (
                    <div className="absolute inset-0 bg-emerald-500/10 pointer-events-none" />
                  )}
                </div>

                {/* Track Metadata & App Badge */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="font-semibold text-white text-xs truncate max-w-[190px]"
                      title={activePlayer.title}
                    >
                      {activePlayer.title}
                    </span>

                    {/* Status Badge */}
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded border uppercase tracking-wider shrink-0 font-bold ${
                        isPlayingMedia
                          ? 'text-emerald-400 bg-emerald-950/40 border-emerald-900/50 animate-pulse'
                          : 'text-amber-400/90 bg-amber-950/30 border-amber-900/40'
                      }`}
                    >
                      {isPlayingMedia ? 'Playing' : 'Paused'}
                    </span>
                  </div>

                  {/* Artist / Channel & App Source */}
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[11px] text-neutral-400 truncate max-w-[150px]">
                      {activePlayer.artist || 'Unknown Artist'}
                    </span>
                    <span className="text-[9px] text-neutral-600">•</span>
                    <span className="text-[9px] px-1 py-0.2 rounded bg-neutral-800/80 text-neutral-300 border border-neutral-700/60 font-sans font-medium flex items-center gap-0.5">
                      <Globe className="w-2.5 h-2.5 text-blue-400" />
                      {activePlayer.appName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Progress Bar & Timers */}
              <div className="space-y-1">
                <div className="w-full h-1.5 bg-neutral-800/80 rounded-full overflow-hidden flex items-center">
                  <div
                    className={`h-full bg-emerald-500 transition-all duration-300 ${
                      duration === 0 ? 'w-full animate-pulse opacity-80' : ''
                    }`}
                    style={duration > 0 ? { width: `${progressPercent}%` } : undefined}
                  />
                </div>
                <div className="flex justify-between items-center text-[10px] text-neutral-500">
                  <span>{formatTime(localElapsed)}</span>
                  <span>
                    {duration > 0 ? formatTime(duration) : (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
                        LIVE
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {/* Controls: Prev, Play/Pause, Next & Active App Indicator */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrevious}
                    disabled={isUpdatingAction}
                    title="Previous Track"
                    className="p-1.5 rounded-lg bg-neutral-900/80 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800 transition-colors"
                  >
                    <SkipBack className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={handleTogglePlay}
                    disabled={isUpdatingAction}
                    title={isPlayingMedia ? 'Pause' : 'Play'}
                    className={`p-2 rounded-xl transition-all shadow-md ${
                      isPlayingMedia
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-glow-green'
                        : 'bg-neutral-800 hover:bg-neutral-700 text-white'
                    }`}
                  >
                    {isPlayingMedia ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4 ml-0.5" />
                    )}
                  </button>

                  <button
                    onClick={handleNext}
                    disabled={isUpdatingAction}
                    title="Next Track"
                    className="p-1.5 rounded-lg bg-neutral-900/80 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800 transition-colors"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Multiple Players Switcher (if more than 1 media app open) */}
                {mediaData.allPlayers.length > 1 ? (
                  <select
                    value={selectedPlayerId}
                    onChange={(e) => setSelectedPlayerId(e.target.value)}
                    className="text-[10px] bg-neutral-900 text-neutral-300 border border-neutral-800 rounded px-1.5 py-1 focus:outline-none"
                  >
                    <option value="active">Active: {activePlayer.appName}</option>
                    {mediaData.allPlayers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.appName}: {p.title.slice(0, 16)}...
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="text-[10px] text-neutral-500 font-mono flex items-center gap-1">
                    <Laptop className="w-3 h-3 text-emerald-400" />
                    <span>System Sync</span>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Standby State when no media is playing on the system */
            <div className="flex flex-col items-center justify-center py-3 text-center space-y-2 bg-neutral-900/40 rounded-lg border border-neutral-800/60 p-3">
              <div className="w-10 h-10 rounded-full bg-neutral-800/60 flex items-center justify-center border border-neutral-700/60 text-emerald-400">
                <RadioTower className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <span className="text-xs text-neutral-200 font-semibold block">
                  Waiting for System Audio
                </span>
                <span className="text-[10px] text-neutral-500 block max-w-[220px] mt-0.5">
                  Play YouTube in Brave/Chrome, Spotify, or any media app to control it here.
                </span>
              </div>
              <button
                onClick={() => setActiveTab('soundscapes')}
                className="text-[10px] px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-emerald-400 border border-neutral-700/80 transition-colors flex items-center gap-1"
              >
                <CloudRain className="w-3 h-3" />
                <span>Play Soundscapes Instead</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Ambient Soundscapes */}
      {activeTab === 'soundscapes' && (
        <div className="flex-1 flex flex-col justify-between my-auto py-1">
          {/* Sound Selector Buttons */}
          <div className="flex items-center gap-1 my-1 overflow-x-auto py-1">
            {SOUNDS.map((snd) => {
              const Icon = snd.icon
              const isSelected = currentSound === snd.id
              return (
                <button
                  key={snd.id}
                  onClick={() => handleSelectSound(snd.id)}
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono transition-all whitespace-nowrap ${
                    isSelected
                      ? 'bg-neutral-800 text-emerald-400 font-semibold border border-neutral-700/80 shadow-subtle'
                      : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900 border border-transparent'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{snd.label}</span>
                </button>
              )
            })}
          </div>

          {/* Visualizer Canvas */}
          <div className="w-full h-9 my-1 bg-neutral-950/40 rounded-lg p-1.5 border border-neutral-800/40 flex items-center justify-center">
            <canvas ref={canvasRef} width={240} height={32} className="w-full h-full" />
          </div>

          <div className="pt-1 flex items-center justify-between">
            <button
              onClick={handleToggleSynth}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                isSynthPlaying
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-glow-green'
                  : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
              }`}
            >
              {isSynthPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isSynthPlaying ? 'Pause Synth' : 'Play Synth'}</span>
            </button>
            <span className="text-[10px] text-neutral-500">Procedural Audio</span>
          </div>
        </div>
      )}

      {/* Bottom Volume Slider (Universal: controls active media & system volume) */}
      <div className="pt-2 border-t border-neutral-800/60 flex items-center justify-between gap-3 text-xs mt-1">
        <div className="flex items-center gap-2 flex-1">
          <button
            onClick={handleToggleMute}
            title={isMuted ? 'Unmute' : 'Mute'}
            className="hover:text-white transition-colors"
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-neutral-400 shrink-0 hover:text-emerald-400" />
            )}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={volume}
            onChange={handleVolumeChange}
            className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            title={`System & Playback Volume: ${Math.round(volume * 100)}%`}
          />
          <span className="text-[10px] text-neutral-400 font-mono w-8 text-right font-semibold">
            {Math.round(volume * 100)}%
          </span>
        </div>
      </div>
    </div>
  )
}
