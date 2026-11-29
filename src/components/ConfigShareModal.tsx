import React, { useState, useRef } from 'react'
import {
  X,
  Download,
  Upload,
  Copy,
  Check,
  FileJson,
  AlertCircle,
  Sparkles,
  Layers,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react'
import { WidgetItem } from '../types/widget'
import {
  createDashboardExport,
  downloadDashboardConfigFile,
  validateAndParseImport,
  ValidationResult,
} from '../services/configExportService'

interface ConfigShareModalProps {
  isOpen: boolean
  onClose: () => void
  widgets: WidgetItem[]
  theme: 'dark' | 'light'
  onApplyImport: (newWidgets: WidgetItem[], mode: 'replace' | 'append') => void
}

export const ConfigShareModal: React.FC<ConfigShareModalProps> = ({
  isOpen,
  onClose,
  widgets,
  theme,
  onApplyImport,
}) => {
  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export')

  // Export State
  const [presetName, setPresetName] = useState('My Ambient Desk')
  const [presetDesc, setPresetDesc] = useState('Custom multi-widget layout')
  const [includeNotes, setIncludeNotes] = useState(false)
  const [isCopied, setIsCopied] = useState(false)

  // Import State
  const [importText, setImportText] = useState('')
  const [validation, setValidation] = useState<ValidationResult | null>(null)
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace')
  const [isDraggingFile, setIsDraggingFile] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

  const isDark = theme === 'dark'

  // Handle Export File Download
  const handleDownloadFile = () => {
    const config = createDashboardExport(widgets, {
      name: presetName,
      description: presetDesc,
      theme,
      includeNotes,
    })
    downloadDashboardConfigFile(config, presetName)
  }

  // Handle Copy to Clipboard
  const handleCopyClipboard = async () => {
    const config = createDashboardExport(widgets, {
      name: presetName,
      description: presetDesc,
      theme,
      includeNotes,
    })
    try {
      await navigator.clipboard.writeText(JSON.stringify(config, null, 2))
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    } catch (e) {
      console.error('Failed to copy to clipboard', e)
    }
  }

  // Process and validate text or file content
  const processImportContent = (content: string) => {
    setImportText(content)
    try {
      const parsed = JSON.parse(content)
      const res = validateAndParseImport(parsed)
      setValidation(res)
    } catch {
      setValidation({
        isValid: false,
        error: 'Invalid JSON format. Please ensure the content is valid JSON syntax.',
      })
    }
  }

  // Handle file select
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      const text = event.target?.result as string
      processImportContent(text)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  // Handle drag and drop over import area
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDraggingFile(false)
    const file = e.dataTransfer.files?.[0]
    if (file && file.name.endsWith('.json')) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const text = event.target?.result as string
        processImportContent(text)
      }
      reader.readAsText(file)
    }
  }

  // Apply Import
  const handleConfirmImport = () => {
    if (!validation?.isValid || !validation.widgets) return
    onApplyImport(validation.widgets, importMode)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in font-mono">
      <div
        className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden flex flex-col transition-all ${
          isDark
            ? 'bg-neutral-900 border-neutral-800 text-neutral-100 shadow-black/80'
            : 'bg-white border-neutral-200 text-neutral-900 shadow-xl'
        }`}
      >
        {/* Modal Header */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b ${
            isDark ? 'border-neutral-800/80 bg-neutral-950/40' : 'border-neutral-200 bg-neutral-50/50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`p-1.5 rounded-lg border ${
                isDark
                  ? 'bg-blue-950/40 border-blue-800/60 text-blue-400'
                  : 'bg-blue-50 border-blue-200 text-blue-600'
              }`}
            >
              <FileJson className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-wide">Configuration Presets</h2>
              <p className={`text-[11px] ${isDark ? 'text-neutral-500' : 'text-neutral-500'}`}>
                Share or import dashboard arrangements
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${
              isDark
                ? 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-neutral-800/60 text-xs px-6 pt-3 gap-2">
          <button
            onClick={() => setActiveTab('export')}
            className={`pb-2.5 px-3 flex items-center gap-1.5 font-semibold transition-all border-b-2 ${
              activeTab === 'export'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Setup</span>
          </button>
          <button
            onClick={() => setActiveTab('import')}
            className={`pb-2.5 px-3 flex items-center gap-1.5 font-semibold transition-all border-b-2 ${
              activeTab === 'import'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Preset</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-6 space-y-4 text-xs">
          {/* TAB 1: EXPORT */}
          {activeTab === 'export' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-neutral-400 font-semibold mb-1">
                  Preset Title
                </label>
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="e.g. Minimalist Trading Desk"
                  className={`w-full px-3 py-2 rounded-lg border text-xs focus:outline-none ${
                    isDark
                      ? 'bg-neutral-950 border-neutral-800 text-white focus:border-blue-500'
                      : 'bg-neutral-50 border-neutral-300 text-neutral-900 focus:border-blue-500'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-neutral-400 font-semibold mb-1">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={presetDesc}
                  onChange={(e) => setPresetDesc(e.target.value)}
                  placeholder="Short note about this setup..."
                  className={`w-full px-3 py-2 rounded-lg border text-xs focus:outline-none ${
                    isDark
                      ? 'bg-neutral-950 border-neutral-800 text-white focus:border-blue-500'
                      : 'bg-neutral-50 border-neutral-300 text-neutral-900 focus:border-blue-500'
                  }`}
                />
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between ${
                  isDark ? 'bg-neutral-950/60 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
                }`}
              >
                <div>
                  <span className="font-semibold block text-neutral-200">Include Personal Scratchpad Notes</span>
                  <span className="text-[10px] text-neutral-500 block">
                    Disable to share publicly without exposing scratchpad text
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={includeNotes}
                  onChange={(e) => setIncludeNotes(e.target.checked)}
                  className="rounded w-4 h-4 accent-blue-500 cursor-pointer"
                />
              </div>

              {/* Summary Pill */}
              <div
                className={`p-3 rounded-xl border flex items-center gap-3 ${
                  isDark ? 'bg-neutral-950 border-neutral-800/80' : 'bg-neutral-50 border-neutral-200'
                }`}
              >
                <Layers className="w-5 h-5 text-blue-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="font-semibold block text-[11px] text-neutral-300">
                    Packaging {widgets.length} Widgets
                  </span>
                  <span className="text-[10px] text-neutral-500 truncate block">
                    Schema v1 • Ready to share on GitHub, Discord, or across screens
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={handleDownloadFile}
                  className="flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition-all shadow-glow-blue"
                >
                  <Download className="w-4 h-4" />
                  <span>Download .JSON</span>
                </button>

                <button
                  onClick={handleCopyClipboard}
                  className={`flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl border transition-all ${
                    isCopied
                      ? 'bg-emerald-950/80 border-emerald-800 text-emerald-400'
                      : isDark
                      ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border-neutral-700'
                      : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border-neutral-300'
                  }`}
                >
                  {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: IMPORT */}
          {activeTab === 'import' && (
            <div className="space-y-4">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".json"
                className="hidden"
              />

              {/* Drag and Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDraggingFile(true)
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`p-5 rounded-2xl border-2 border-dashed text-center cursor-pointer transition-all ${
                  isDraggingFile
                    ? 'border-emerald-500 bg-emerald-950/20'
                    : isDark
                    ? 'border-neutral-800 hover:border-neutral-700 bg-neutral-950/40'
                    : 'border-neutral-300 hover:border-neutral-400 bg-neutral-50'
                }`}
              >
                <Upload className="w-6 h-6 mx-auto mb-2 text-emerald-400 animate-bounce" />
                <span className="font-semibold block text-neutral-200">
                  Click to select JSON or drop file here
                </span>
                <span className="text-[10px] text-neutral-500 block mt-0.5">
                  Accepts official schema v1 envelopes or legacy dashboard backups
                </span>
              </div>

              {/* Or paste JSON text */}
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-400 font-semibold mb-1">
                  Or Paste Raw JSON:
                </label>
                <textarea
                  value={importText}
                  onChange={(e) => processImportContent(e.target.value)}
                  placeholder="Paste JSON configuration payload here..."
                  rows={3}
                  className={`w-full px-3 py-2 rounded-xl border text-[11px] font-mono focus:outline-none resize-none ${
                    isDark
                      ? 'bg-neutral-950 border-neutral-800 text-neutral-300 focus:border-emerald-500'
                      : 'bg-neutral-50 border-neutral-300 text-neutral-900 focus:border-emerald-500'
                  }`}
                />
              </div>

              {/* Validation Status Preview */}
              {validation && (
                <div
                  className={`p-3 rounded-xl border flex items-start gap-2.5 ${
                    validation.isValid
                      ? 'bg-emerald-950/30 border-emerald-900/60 text-emerald-300'
                      : 'bg-rose-950/30 border-rose-900/60 text-rose-300'
                  }`}
                >
                  {validation.isValid ? (
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 text-[11px]">
                    {validation.isValid ? (
                      <>
                        <span className="font-bold block">
                          Valid Preset: {validation.config?.metadata.name || 'Custom Setup'}
                        </span>
                        <span className="text-[10px] opacity-80 block">
                          {validation.widgets?.length} recognized widgets • Version{' '}
                          {validation.config?.version}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-bold block">Import Rejected</span>
                        <span className="text-[10px] opacity-80 block">{validation.error}</span>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Import Strategy (Replace vs Append) */}
              {validation?.isValid && (
                <div className="space-y-2 pt-1">
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-400 font-semibold">
                    Import Mode:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setImportMode('replace')}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        importMode === 'replace'
                          ? 'bg-emerald-950/40 border-emerald-500/80 text-emerald-300'
                          : isDark
                          ? 'bg-neutral-950 border-neutral-800 text-neutral-400'
                          : 'bg-neutral-50 border-neutral-200 text-neutral-600'
                      }`}
                    >
                      <span className="font-bold block text-xs">Replace All</span>
                      <span className="text-[9px] opacity-75 block">
                        Overwrites current layout with preset
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setImportMode('append')}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        importMode === 'append'
                          ? 'bg-emerald-950/40 border-emerald-500/80 text-emerald-300'
                          : isDark
                          ? 'bg-neutral-950 border-neutral-800 text-neutral-400'
                          : 'bg-neutral-50 border-neutral-200 text-neutral-600'
                      }`}
                    >
                      <span className="font-bold block text-xs">Append to Bottom</span>
                      <span className="text-[9px] opacity-75 block">
                        Adds preset widgets to current layout
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Confirm Import Action */}
              <div className="pt-2">
                <button
                  disabled={!validation?.isValid}
                  onClick={handleConfirmImport}
                  className={`w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold transition-all ${
                    validation?.isValid
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-glow-green cursor-pointer'
                      : 'bg-neutral-800 text-neutral-500 cursor-not-allowed border border-neutral-700/40'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    Apply {validation?.widgets ? `${validation.widgets.length} Widgets` : 'Configuration'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
