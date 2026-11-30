import { WidgetItem, WidgetType } from '../types/widget'

export interface ConfigExportMetadata {
  name?: string
  description?: string
  exportedAt: string
  theme?: 'dark' | 'light'
  version: number
  author?: string
}

export interface ExportedDashboardConfig {
  $schema: string
  version: number
  metadata: ConfigExportMetadata
  layout: {
    columns: number
    widgets: WidgetItem[]
  }
}

const VALID_WIDGET_TYPES: Set<WidgetType> = new Set([
  'clock',
  'stock-chart',
  'stock-overview',
  'weather',
  'system',
  'calendar',
  'media-player',
  'quick-notes',
  'news',
])

export interface ExportOptions {
  name?: string
  description?: string
  theme?: 'dark' | 'light'
  includeNotes?: boolean
}

/**
 * Serializes and packages current widget layout into a shareable schema v1 envelope
 */
export function createDashboardExport(
  widgets: WidgetItem[],
  options: ExportOptions = {}
): ExportedDashboardConfig {
  const sanitizedWidgets: WidgetItem[] = widgets.map((w) => {
    const configCopy = { ...w.config }
    if (!options.includeNotes && w.type === 'quick-notes') {
      delete configCopy.noteContent
    }

    return {
      id: w.id,
      type: w.type,
      title: w.title,
      colSpan: Math.max(1, Math.min(12, Number(w.colSpan) || 4)),
      rowSpan: w.rowSpan ? Math.max(1, Math.min(4, Number(w.rowSpan) || 1)) : undefined,
      config: configCopy,
    }
  })

  return {
    $schema: 'https://widgetscreen.dev/schema/v1.json',
    version: 1,
    metadata: {
      name: options.name?.trim() || 'My Ambient Dashboard',
      description: options.description?.trim() || 'Custom ambient widget configuration',
      exportedAt: new Date().toISOString(),
      theme: options.theme || 'dark',
      version: 1,
    },
    layout: {
      columns: 12,
      widgets: sanitizedWidgets,
    },
  }
}

/**
 * Triggers a browser download of the exported configuration
 */
export function downloadDashboardConfigFile(
  config: ExportedDashboardConfig,
  fileName?: string
): void {
  const blob = new Blob([JSON.stringify(config, null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const nameSafe = (fileName || config.metadata.name || 'ambient-config')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')

  const dateStr = new Date().toISOString().slice(0, 10)
  a.href = url
  a.download = `${nameSafe}-${dateStr}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export interface ValidationResult {
  isValid: boolean
  error?: string
  config?: ExportedDashboardConfig
  widgets?: WidgetItem[]
}

/**
 * Validates, normalizes, and sanitizes imported JSON (supports both legacy raw array and v1 envelope)
 */
export function validateAndParseImport(rawJson: unknown): ValidationResult {
  if (!rawJson) {
    return { isValid: false, error: 'Empty file or input provided.' }
  }

  let widgetsCandidate: unknown = null
  let metadata: ConfigExportMetadata = {
    name: 'Imported Preset',
    exportedAt: new Date().toISOString(),
    version: 1,
  }

  // Handle envelope vs raw legacy array
  if (Array.isArray(rawJson)) {
    widgetsCandidate = rawJson
  } else if (typeof rawJson === 'object' && rawJson !== null) {
    const obj = rawJson as Record<string, unknown>
    if (obj.layout && typeof obj.layout === 'object' && Array.isArray((obj.layout as any).widgets)) {
      widgetsCandidate = (obj.layout as any).widgets
      if (obj.metadata && typeof obj.metadata === 'object') {
        metadata = { ...metadata, ...(obj.metadata as any) }
      }
    } else if (Array.isArray(obj.widgets)) {
      widgetsCandidate = obj.widgets
    }
  }

  if (!Array.isArray(widgetsCandidate)) {
    return {
      isValid: false,
      error: 'Unrecognized structure. File must be a valid WidgetScreen config envelope or widget list.',
    }
  }

  if (widgetsCandidate.length === 0) {
    return {
      isValid: false,
      error: 'Config contains 0 widgets.',
    }
  }

  const sanitizedWidgets: WidgetItem[] = []
  const usedIds = new Set<string>()

  for (let i = 0; i < widgetsCandidate.length; i++) {
    const item = widgetsCandidate[i]
    if (!item || typeof item !== 'object') continue

    const rawType = (item as any).type
    if (!VALID_WIDGET_TYPES.has(rawType)) {
      continue // Skip unknown widgets for forward compatibility
    }

    // Clean and ensure unique ID
    let id = typeof (item as any).id === 'string' && (item as any).id.trim()
      ? (item as any).id.trim()
      : `${rawType}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`

    if (usedIds.has(id)) {
      id = `${id}-${Math.random().toString(36).substring(2, 6)}`
    }
    usedIds.add(id)

    const title = typeof (item as any).title === 'string' ? (item as any).title.slice(0, 50) : rawType
    const colSpan = Math.max(1, Math.min(12, Number((item as any).colSpan) || 4))
    const rowSpan = (item as any).rowSpan ? Math.max(1, Math.min(4, Number((item as any).rowSpan) || 1)) : undefined
    const config = (item as any).config && typeof (item as any).config === 'object' ? (item as any).config : {}

    sanitizedWidgets.push({
      id,
      type: rawType,
      title,
      colSpan,
      rowSpan,
      config,
    })
  }

  if (sanitizedWidgets.length === 0) {
    return {
      isValid: false,
      error: 'No recognized widgets found in this configuration file.',
    }
  }

  const validatedConfig: ExportedDashboardConfig = {
    $schema: 'https://widgetscreen.dev/schema/v1.json',
    version: 1,
    metadata,
    layout: {
      columns: 12,
      widgets: sanitizedWidgets,
    },
  }

  return {
    isValid: true,
    config: validatedConfig,
    widgets: sanitizedWidgets,
  }
}
