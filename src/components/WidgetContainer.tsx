import React, { useState, useRef } from 'react'
import {
  Settings,
  Trash2,
  Maximize2,
  GripVertical,
  Scaling,
} from 'lucide-react'
import { WidgetItem, WidgetConfig } from '../types/widget'
import { ClockWidget } from './widgets/ClockWidget'
import { StockChartWidget } from './widgets/StockChartWidget'
import { StockOverviewWidget } from './widgets/StockOverviewWidget'
import { WeatherWidget } from './widgets/WeatherWidget'
import { SystemStatsWidget } from './widgets/SystemStatsWidget'
import { CalendarWidget } from './widgets/CalendarWidget'
import { MediaPlayerWidget } from './widgets/MediaPlayerWidget'
import { QuickNotesWidget } from './widgets/QuickNotesWidget'
import { NewsCardWidget } from './widgets/NewsCardWidget'
import { WidgetSettingsModal } from './WidgetSettingsModal'

interface WidgetContainerProps {
  widget: WidgetItem
  theme?: 'dark' | 'light'
  isEditMode: boolean
  isDragging?: boolean
  isHoverTarget?: boolean
  isResizing?: boolean
  containerWidth: number
  onDelete: (id: string) => void
  onUpdate: (id: string, updatedConfig: Partial<WidgetConfig>, colSpan?: number) => void
  onDragStart?: (e: React.DragEvent, id: string) => void
  onDragEnd?: (id: string) => void
  onDragOver?: (e: React.DragEvent, targetId: string) => void
  onDrop?: (e: React.DragEvent, targetId: string) => void
  onStartResize?: (e: React.PointerEvent, widget: WidgetItem, containerWidth: number) => void
}

const WidgetContainerComponent: React.FC<WidgetContainerProps> = ({
  widget,
  theme = 'dark',
  isEditMode,
  isDragging,
  isHoverTarget,
  isResizing,
  containerWidth,
  onDelete,
  onUpdate,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  onStartResize,
}) => {
  const [showSettings, setShowSettings] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  // Map 1-12 column spans to responsive Tailwind classes
  const getColSpanClass = (span: number) => {
    switch (span) {
      case 1:
        return 'col-span-12 sm:col-span-1'
      case 2:
        return 'col-span-12 sm:col-span-2'
      case 3:
        return 'col-span-12 sm:col-span-6 lg:col-span-3'
      case 4:
        return 'col-span-12 sm:col-span-6 lg:col-span-4'
      case 5:
        return 'col-span-12 sm:col-span-6 lg:col-span-5'
      case 6:
        return 'col-span-12 sm:col-span-6 lg:col-span-6'
      case 7:
        return 'col-span-12 lg:col-span-7'
      case 8:
        return 'col-span-12 lg:col-span-8'
      case 9:
        return 'col-span-12 lg:col-span-9'
      case 10:
        return 'col-span-12 lg:col-span-10'
      case 11:
        return 'col-span-12 lg:col-span-11'
      case 12:
      default:
        return 'col-span-12'
    }
  }

  const cycleColSpan = () => {
    const cycle = [3, 4, 6, 8, 12]
    const currentIdx = cycle.indexOf(widget.colSpan)
    const nextCol = cycle[(currentIdx + 1) % cycle.length]
    onUpdate(widget.id, {}, nextCol)
  }

  const renderWidgetContent = () => {
    switch (widget.type) {
      case 'clock':
        return (
          <ClockWidget
            config={widget.config}
            onUpdateConfig={(newCfg) => onUpdate(widget.id, newCfg)}
          />
        )
      case 'stock-chart':
        return (
          <StockChartWidget
            config={widget.config}
            theme={theme}
            onUpdateConfig={(newCfg) => onUpdate(widget.id, newCfg)}
          />
        )
      case 'stock-overview':
        return <StockOverviewWidget config={widget.config} theme={theme} />
      case 'weather':
        return (
          <WeatherWidget
            config={widget.config}
            onUpdateConfig={(newCfg) => onUpdate(widget.id, newCfg)}
          />
        )
      case 'system':
        return <SystemStatsWidget config={widget.config} />
      case 'calendar':
        return <CalendarWidget config={widget.config} />
      case 'media-player':
        return <MediaPlayerWidget config={widget.config} />
      case 'quick-notes':
        return (
          <QuickNotesWidget
            config={widget.config}
            onUpdateConfig={(newCfg) => onUpdate(widget.id, newCfg)}
          />
        )
      case 'news':
        return (
          <NewsCardWidget
            config={widget.config}
            onUpdateConfig={(newCfg) => onUpdate(widget.id, newCfg)}
          />
        )
      default:
        return <div className="text-xs text-neutral-500">Unknown widget type</div>
    }
  }

  return (
    <>
      <div
        id={`widget-${widget.id}`}
        ref={cardRef}
        draggable={isEditMode}
        onDragStart={(e) => onDragStart && onDragStart(e, widget.id)}
        onDragEnd={() => onDragEnd && onDragEnd(widget.id)}
        onDragOver={(e) => onDragOver && onDragOver(e, widget.id)}
        onDrop={(e) => onDrop && onDrop(e, widget.id)}
        className={`${getColSpanClass(widget.colSpan)} relative group transition-all duration-300 ease-out flex flex-col rounded-xl overflow-hidden ${
          isDragging
            ? 'opacity-30 scale-95 border-2 border-dashed border-neutral-600'
            : isHoverTarget
            ? 'glass-panel border-2 border-emerald-400 bg-emerald-950/20 shadow-glow-green scale-[1.01]'
            : isResizing
            ? 'glass-panel border-2 border-blue-400 shadow-glow-blue scale-[1.01]'
            : isEditMode
            ? 'glass-panel border-2 border-dashed border-blue-500/40 p-3 shadow-glow-blue hover:border-blue-400/70'
            : 'glass-panel hover:border-neutral-700/80 p-4 shadow-subtle'
        }`}
        style={{
          minHeight: widget.type === 'stock-chart' ? '460px' : widget.type === 'calendar' ? '440px' : '190px',
        }}
      >
        {/* Edit Mode Header Overlay */}
        {isEditMode && (
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-neutral-800 text-xs font-mono select-none">
            {/* Drag Handle and Title */}
            <div
              className="flex items-center gap-1.5 text-neutral-300 font-semibold truncate cursor-grab active:cursor-grabbing hover:text-white transition-colors"
              title="Click and drag to reposition widget"
            >
              <GripVertical className="w-4 h-4 text-blue-400 shrink-0" />
              <span className="truncate">{widget.title}</span>
              <span className="text-[10px] text-blue-400 bg-blue-950/60 px-1.5 py-0.5 rounded border border-blue-900/40 shrink-0">
                {widget.colSpan}/12
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* Width cycle button */}
              <button
                onClick={cycleColSpan}
                title="Cycle column width (or drag bottom-right corner)"
                className="p-1 rounded hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors flex items-center gap-1 text-[11px]"
              >
                <Maximize2 className="w-3 h-3" />
              </button>

              {/* Settings */}
              <button
                onClick={() => setShowSettings(true)}
                title="Configure widget"
                className="p-1 rounded hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
              >
                <Settings className="w-3.5 h-3.5 text-blue-400" />
              </button>

              {/* Delete */}
              <button
                onClick={() => onDelete(widget.id)}
                title="Remove widget"
                className="p-1 rounded hover:bg-red-950/50 text-neutral-400 hover:text-red-400 transition-colors ml-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Inner Content */}
        <div className="flex-1 w-full h-full flex flex-col">{renderWidgetContent()}</div>

        {/* Mouse Drag Resize Handle (Bottom-Right Corner) */}
        {isEditMode && (
          <div
            onPointerDown={(e) => onStartResize && onStartResize(e, widget, containerWidth)}
            title="Click and drag mouse horizontally to expand or shrink width"
            className="absolute bottom-1 right-1 p-1 rounded-tl-lg bg-neutral-900/80 hover:bg-blue-600/80 border-t border-l border-neutral-700/60 hover:border-blue-400 text-neutral-500 hover:text-white cursor-nwse-resize transition-all z-20 group/handle flex items-center justify-center"
          >
            <Scaling className="w-3.5 h-3.5" />
          </div>
        )}
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <WidgetSettingsModal
          widget={widget}
          onClose={() => setShowSettings(false)}
          onSave={(id, updatedConfig, newColSpan) => {
            onUpdate(id, updatedConfig, newColSpan)
            setShowSettings(false)
          }}
        />
      )}
    </>
  )
}

export const WidgetContainer = React.memo(WidgetContainerComponent)
