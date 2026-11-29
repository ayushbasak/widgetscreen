import React, { useState, useEffect } from 'react'
import {
  Maximize,
  Minimize,
  Sliders,
  Check,
  Plus,
  RotateCcw,
  Download,
  Upload,
  LayoutGrid,
  Sun,
  Moon,
} from 'lucide-react'

interface NavbarProps {
  isEditMode: boolean
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  onToggleEditMode: () => void
  onOpenAddWidget: () => void
  onResetLayout: () => void
  onExportLayout: () => void
  onImportLayout: () => void
}

export const Navbar: React.FC<NavbarProps> = ({
  isEditMode,
  theme,
  onToggleTheme,
  onToggleEditMode,
  onOpenAddWidget,
  onResetLayout,
  onExportLayout,
  onImportLayout,
}) => {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false)
  const [isHovered, setIsHovered] = useState<boolean>(false)

  // Listen for fullscreen change events
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', handleFsChange)
    return () => document.removeEventListener('fullscreenchange', handleFsChange)
  }, [])

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return
      }

      if (e.key === 'e' || e.key === 'E') {
        e.preventDefault()
        onToggleEditMode()
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        toggleFullscreen()
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault()
        onToggleTheme()
      } else if (e.key === 'Escape' && isEditMode) {
        onToggleEditMode()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isEditMode, onToggleEditMode, onToggleTheme])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.warn('Error attempting to enable fullscreen:', err)
      })
    } else {
      document.exitFullscreen().catch(() => {})
    }
  }

  const isDark = theme === 'dark'

  return (
    <header
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`fixed top-0 left-0 right-0 z-40 px-6 py-2.5 transition-all duration-300 select-none ${
        isEditMode
          ? isDark
            ? 'bg-neutral-950/90 border-b border-blue-500/30 backdrop-blur-md shadow-lg opacity-100'
            : 'bg-white/95 border-b border-blue-400/40 backdrop-blur-md shadow-md opacity-100'
          : isHovered
          ? isDark
            ? 'bg-neutral-950/80 border-b border-white/5 backdrop-blur-md opacity-100'
            : 'bg-white/90 border-b border-neutral-200/80 backdrop-blur-md opacity-100 shadow-sm'
          : 'bg-transparent opacity-0 pointer-events-none hover:opacity-100 hover:pointer-events-auto'
      }`}
    >
      <div className="max-w-[1920px] mx-auto flex items-center justify-between pointer-events-auto">
        {/* Brand / Title */}
        <div className="flex items-center gap-2.5 font-mono">
          <div
            className={`p-1.5 rounded-lg border ${
              isDark
                ? 'bg-white/5 border-white/10 text-emerald-400'
                : 'bg-emerald-50 border-emerald-200 text-emerald-600'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </div>
          <div>
            <span
              className={`text-xs font-bold tracking-wider uppercase ${
                isDark ? 'text-white' : 'text-neutral-900'
              }`}
            >
              Ambient Desk
            </span>
            <span
              className={`text-[10px] ml-2 hidden sm:inline ${
                isDark ? 'text-neutral-500' : 'text-neutral-400'
              }`}
            >
              1080p Monitor Display
            </span>
          </div>
        </div>

        {/* Center Hint */}
        {isEditMode ? (
          <div
            className={`hidden md:flex items-center gap-2 text-xs font-mono px-3 py-1 rounded-full border ${
              isDark
                ? 'text-blue-400 bg-blue-950/40 border-blue-900/50'
                : 'text-blue-700 bg-blue-50 border-blue-200'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            <span>Edit Mode — Drag to move • Drag corner to resize</span>
          </div>
        ) : (
          <div
            className={`text-[11px] font-mono hidden lg:block ${
              isDark ? 'text-neutral-600' : 'text-neutral-400'
            }`}
          >
            <kbd className="px-1.5 py-0.5 rounded bg-neutral-800/20 border border-neutral-700/30">E</kbd> edit • <kbd className="px-1.5 py-0.5 rounded bg-neutral-800/20 border border-neutral-700/30">F</kbd> fullscreen • <kbd className="px-1.5 py-0.5 rounded bg-neutral-800/20 border border-neutral-700/30">T</kbd> theme
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center gap-2 font-mono text-xs">
          {/* Light / Dark Mode Toggle Button */}
          <button
            onClick={onToggleTheme}
            title={`Switch to ${isDark ? 'Light' : 'Dark'} Mode (T)`}
            className={`p-1.5 rounded-lg border transition-all ${
              isDark
                ? 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border-neutral-800'
                : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700 hover:text-neutral-900 border-neutral-300'
            }`}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-500" />}
          </button>

          {isEditMode ? (
            <>
              {/* Add Widget Button */}
              <button
                onClick={onOpenAddWidget}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition-all shadow-glow-green"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Widget</span>
              </button>

              {/* Reset Layout */}
              <button
                onClick={onResetLayout}
                title="Reset to default layout"
                className={`p-1.5 rounded-lg border transition-colors ${
                  isDark
                    ? 'bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border-neutral-800'
                    : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600 hover:text-neutral-900 border-neutral-300'
                }`}
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              {/* Export */}
              <button
                onClick={onExportLayout}
                title="Export layout configuration"
                className={`p-1.5 rounded-lg border transition-colors ${
                  isDark
                    ? 'bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border-neutral-800'
                    : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600 hover:text-neutral-900 border-neutral-300'
                }`}
              >
                <Download className="w-4 h-4" />
              </button>

              {/* Import */}
              <button
                onClick={onImportLayout}
                title="Import layout configuration"
                className={`p-1.5 rounded-lg border transition-colors ${
                  isDark
                    ? 'bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border-neutral-800'
                    : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600 hover:text-neutral-900 border-neutral-300'
                }`}
              >
                <Upload className="w-4 h-4" />
              </button>

              {/* Done / Exit Edit Mode */}
              <button
                onClick={onToggleEditMode}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium transition-all shadow-glow-blue ml-1"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Done</span>
              </button>
            </>
          ) : (
            <>
              {/* Edit Layout Button */}
              <button
                onClick={onToggleEditMode}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all ${
                  isDark
                    ? 'bg-neutral-900/90 hover:bg-neutral-800 text-neutral-300 hover:text-white border-neutral-800'
                    : 'bg-white hover:bg-neutral-100 text-neutral-700 hover:text-neutral-900 border-neutral-300 shadow-sm'
                }`}
              >
                <Sliders className="w-3.5 h-3.5 text-blue-400" />
                <span>Edit</span>
              </button>

              {/* Fullscreen Toggle */}
              <button
                onClick={toggleFullscreen}
                title="Toggle Fullscreen (F11)"
                className={`p-1.5 rounded-lg border transition-all ${
                  isDark
                    ? 'bg-neutral-900/90 hover:bg-neutral-800 text-neutral-300 hover:text-white border-neutral-800'
                    : 'bg-white hover:bg-neutral-100 text-neutral-700 hover:text-neutral-900 border-neutral-300 shadow-sm'
                }`}
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
