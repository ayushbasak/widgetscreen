import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Navbar } from './components/Navbar'
import { WidgetContainer } from './components/WidgetContainer'
import { WidgetDrawer } from './components/WidgetDrawer'
import { ConfigShareModal } from './components/ConfigShareModal'
import { DEFAULT_WIDGETS } from './constants/defaultWidgets'
import { WidgetItem, WidgetConfig } from './types/widget'
import { useLocalStorage } from './hooks/useLocalStorage'
import { useDashboardDnD } from './hooks/useDashboardDnD'

export const App: React.FC = () => {
  const [widgets, setWidgets] = useLocalStorage<WidgetItem[]>('widgetscreen_layout_v1', DEFAULT_WIDGETS)
  const [theme, setTheme] = useLocalStorage<'dark' | 'light'>('widgetscreen_theme', 'dark')
  const [isEditMode, setIsEditMode] = useState<boolean>(false)
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false)
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false)
  const [gridWidth, setGridWidth] = useState<number>(1200)

  // Sync theme class on <html> element
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
      document.documentElement.classList.remove('light')
    } else {
      document.documentElement.classList.remove('dark')
      document.documentElement.classList.add('light')
    }
  }, [theme])

  const gridRef = useRef<HTMLDivElement>(null)

  // Track grid container width for mouse drag calculations
  useEffect(() => {
    const updateWidth = () => {
      if (gridRef.current) {
        setGridWidth(gridRef.current.clientWidth)
      }
    }
    updateWidth()
    window.addEventListener('resize', updateWidth)
    return () => window.removeEventListener('resize', updateWidth)
  }, [])

  // Drag and Drop & Mouse Resize hook
  const {
    draggedWidgetId,
    hoverTargetId,
    isResizingId,
    resizePreviewCol,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop,
    startMouseResize,
  } = useDashboardDnD({
    setWidgets,
    isEditMode,
  })

  const handleDeleteWidget = useCallback((id: string) => {
    setWidgets((prev) => prev.filter((w) => w.id !== id))
  }, [setWidgets])

  const handleUpdateWidget = useCallback((id: string, updatedConfig: Partial<WidgetConfig>, colSpan?: number) => {
    setWidgets((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w
        return {
          ...w,
          colSpan: colSpan !== undefined ? colSpan : w.colSpan,
          config: {
            ...w.config,
            ...updatedConfig,
          },
        }
      })
    )
  }, [setWidgets])

  const handleAddWidget = useCallback((newWidget: WidgetItem) => {
    setWidgets((prev) => [...prev, newWidget])
  }, [setWidgets])

  const handleResetLayout = () => {
    if (window.confirm('Reset dashboard to default widget arrangement?')) {
      setWidgets(DEFAULT_WIDGETS)
    }
  }

  const handleOpenConfigModal = () => {
    setIsShareModalOpen(true)
  }

  const handleApplyImport = (newWidgets: WidgetItem[], mode: 'replace' | 'append') => {
    if (mode === 'replace') {
      setWidgets(newWidgets)
    } else {
      setWidgets((prev) => [...prev, ...newWidgets])
    }
  }

  return (
    <div
      className={`relative min-h-screen flex flex-col font-sans transition-colors duration-200 ${
        theme === 'dark'
          ? 'bg-[#050507] text-neutral-100 selection:bg-neutral-800'
          : 'bg-[#eef2f6] text-slate-900 selection:bg-blue-100'
      }`}
    >
      {/* Top Navbar */}
      <Navbar
        isEditMode={isEditMode}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onToggleEditMode={() => setIsEditMode(!isEditMode)}
        onOpenAddWidget={() => setIsDrawerOpen(true)}
        onResetLayout={handleResetLayout}
        onExportLayout={handleOpenConfigModal}
        onImportLayout={handleOpenConfigModal}
      />

      {/* Main Dashboard Container */}
      <main className="flex-1 w-full max-w-[1920px] mx-auto px-4 sm:px-6 pt-5 pb-6">
        {/* Ambient Top spacing buffer when navbar is active */}
        <div className={`transition-all duration-300 ${isEditMode ? 'h-12' : 'h-2'}`} />

        {/* 12-Column Grid */}
        <div ref={gridRef} className="grid grid-cols-12 gap-3.5 items-stretch relative">
          {widgets.map((widget) => (
            <WidgetContainer
              key={widget.id}
              widget={widget}
              theme={theme}
              isEditMode={isEditMode}
              isDragging={draggedWidgetId === widget.id}
              isHoverTarget={hoverTargetId === widget.id}
              isResizing={isResizingId === widget.id}
              containerWidth={gridWidth}
              onDelete={handleDeleteWidget}
              onUpdate={handleUpdateWidget}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onStartResize={startMouseResize}
            />
          ))}
        </div>

        {/* Floating Resize Live Badge */}
        {isResizingId && resizePreviewCol !== null && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-neutral-900/90 border border-blue-500 text-white px-4 py-2 rounded-full font-mono text-xs shadow-2xl flex items-center gap-2 backdrop-blur-md animate-in fade-in zoom-in-95">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
            <span>Resize: <b>{resizePreviewCol} / 12 Columns</b> ({Math.round((resizePreviewCol / 12) * 100)}% width) • Release to snap</span>
          </div>
        )}

        {/* Empty state if all widgets are removed */}
        {widgets.length === 0 && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center font-mono">
            <p className="text-neutral-500 mb-4 text-sm">No widgets currently on your screen</p>
            <button
              onClick={() => setIsDrawerOpen(true)}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-glow-green transition-all"
            >
              + Add First Widget
            </button>
          </div>
        )}
      </main>

      {/* Add Widget Drawer */}
      <WidgetDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onAddWidget={handleAddWidget}
      />

      {/* Configuration Export & Import Modal */}
      <ConfigShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        widgets={widgets}
        theme={theme}
        onApplyImport={handleApplyImport}
      />
    </div>
  )
}

export default App
