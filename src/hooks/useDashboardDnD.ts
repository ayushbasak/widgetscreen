import { useState, useCallback, useRef } from 'react'
import { WidgetItem } from '../types/widget'

interface UseDashboardDnDProps {
  setWidgets: (widgets: WidgetItem[] | ((prev: WidgetItem[]) => WidgetItem[])) => void
  isEditMode: boolean
}

export function useDashboardDnD({ setWidgets, isEditMode }: UseDashboardDnDProps) {
  const [draggedWidgetId, setDraggedWidgetId] = useState<string | null>(null)
  const [hoverTargetId, setHoverTargetId] = useState<string | null>(null)
  const [isResizingId, setIsResizingId] = useState<string | null>(null)
  const [resizePreviewCol, setResizePreviewCol] = useState<number | null>(null)

  const dragOverThrottleRef = useRef<number>(0)

  // Drag handlers
  const handleDragStart = useCallback(
    (e: React.DragEvent, id: string) => {
      if (!isEditMode) return
      setDraggedWidgetId(id)
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', id)

      // Add a slight delay for drag preview styling
      setTimeout(() => {
        const el = document.getElementById(`widget-${id}`)
        if (el) el.classList.add('opacity-40')
      }, 0)
    },
    [isEditMode]
  )

  const handleDragEnd = useCallback(
    (id: string) => {
      setDraggedWidgetId(null)
      setHoverTargetId(null)
      const el = document.getElementById(`widget-${id}`)
      if (el) el.classList.remove('opacity-40')
    },
    []
  )

  const handleDragOver = useCallback(
    (e: React.DragEvent, targetId: string) => {
      if (!isEditMode || !draggedWidgetId || draggedWidgetId === targetId) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'move'

      const now = Date.now()
      if (now - dragOverThrottleRef.current < 80) return // Throttle reflow calculations
      dragOverThrottleRef.current = now

      setHoverTargetId(targetId)

      // Auto-reflow: reorder array in real-time
      setWidgets((prev) => {
        const fromIdx = prev.findIndex((w) => w.id === draggedWidgetId)
        const toIdx = prev.findIndex((w) => w.id === targetId)
        if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return prev

        const next = [...prev]
        const [movedItem] = next.splice(fromIdx, 1)
        next.splice(toIdx, 0, movedItem)
        return next
      })
    },
    [isEditMode, draggedWidgetId, setWidgets]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent, _targetId: string) => {
      e.preventDefault()
      setHoverTargetId(null)
      setDraggedWidgetId(null)
    },
    []
  )

  // Interactive mouse resize handlers
  const startMouseResize = useCallback(
    (e: React.PointerEvent, widget: WidgetItem, containerWidth: number) => {
      if (!isEditMode) return
      e.preventDefault()
      e.stopPropagation()

      const startX = e.clientX
      const startColSpan = widget.colSpan
      const colWidth = Math.max(containerWidth / 12, 40)
      setIsResizingId(widget.id)
      setResizePreviewCol(startColSpan)

      let currentTargetColSpan = startColSpan

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const deltaX = moveEvent.clientX - startX
        const deltaCols = Math.round(deltaX / colWidth)
        const targetColSpan = Math.max(2, Math.min(12, startColSpan + deltaCols))
        if (targetColSpan !== currentTargetColSpan) {
          currentTargetColSpan = targetColSpan
          setResizePreviewCol(targetColSpan)
        }
      }

      const handlePointerUp = () => {
        window.removeEventListener('pointermove', handlePointerMove)
        window.removeEventListener('pointerup', handlePointerUp)

        // Commit column width change once on pointer release, eliminating 60fps re-render barrage
        if (currentTargetColSpan !== startColSpan) {
          setWidgets((prev) =>
            prev.map((w) => (w.id === widget.id ? { ...w, colSpan: currentTargetColSpan } : w))
          )
        }
        setIsResizingId(null)
        setResizePreviewCol(null)
      }

      window.addEventListener('pointermove', handlePointerMove)
      window.addEventListener('pointerup', handlePointerUp)
    },
    [isEditMode, setWidgets]
  )

  return {
    draggedWidgetId,
    hoverTargetId,
    isResizingId,
    resizePreviewCol,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop,
    startMouseResize,
  }
}
