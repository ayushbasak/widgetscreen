import React, { useState, useRef, useEffect } from 'react'
import { FileText, Check } from 'lucide-react'
import { WidgetConfig } from '../../types/widget'

interface QuickNotesWidgetProps {
  config: WidgetConfig
  onUpdateConfig?: (newConfig: Partial<WidgetConfig>) => void
}

const STORAGE_KEY = 'widgetscreen_quick_note'
const DEFAULT_NOTE = '• Focus goal for today: Ship widget screen\n• Monitor indices at 2:00 PM\n• Daily sync scheduled'

export const QuickNotesWidget: React.FC<QuickNotesWidgetProps> = ({ config, onUpdateConfig }) => {
  const [note, setNote] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      return saved !== null ? JSON.parse(saved) : config.noteContent || DEFAULT_NOTE
    } catch {
      return config.noteContent || DEFAULT_NOTE
    }
  })

  const [isSaving, setIsSaving] = useState<boolean>(false)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value
    setNote(text)
    setIsSaving(true)

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }

    debounceTimerRef.current = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(text))
      } catch (err) {
        console.warn('Failed saving note to localStorage:', err)
      }

      if (onUpdateConfig) {
        onUpdateConfig({ noteContent: text })
      }
      setIsSaving(false)
    }, 400)
  }

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  return (
    <div className="flex flex-col h-full w-full select-none p-2 justify-between">
      <div className="flex items-center justify-between text-xs text-neutral-500 font-mono mb-2">
        <span className="flex items-center gap-1.5 uppercase tracking-wider text-neutral-300 font-semibold">
          <FileText className="w-3.5 h-3.5 text-amber-400" /> Desk Scratchpad
        </span>
        <span className="flex items-center gap-1 text-[10px] text-neutral-400 font-mono">
          {isSaving ? (
            <span className="flex items-center gap-1 text-amber-400">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping inline-block" />
              Saving...
            </span>
          ) : (
            <span className="flex items-center gap-1 text-emerald-400/90">
              <Check className="w-3 h-3 text-emerald-400" /> Saved
            </span>
          )}
        </span>
      </div>

      <textarea
        value={note}
        onChange={handleChange}
        placeholder="Type quick thoughts, monitor notes, or scratchpad items..."
        className="flex-1 w-full bg-neutral-900/50 border border-neutral-800/80 rounded-lg p-2.5 text-xs text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-neutral-700 font-mono resize-none leading-relaxed"
      />
    </div>
  )
}
