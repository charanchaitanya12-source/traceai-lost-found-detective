import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Calendar,
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MapPin,
  ScanLine,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  UploadCloud,
  UserCheck,
  Vault,
  X,
} from 'lucide-react'
import {
  CATEGORIES,
  SAMPLE_UPLOAD_PRESETS,
  SampleUploadPreset,
  ZONE_LOCATIONS,
} from '../data/mockCases'
import {
  ExtractedTag,
  HubZone,
  ItemCategory,
  ItemVisualKind,
  LostFoundCase,
  TraceUser,
} from '../types'
import {
  analyzeImageWithSmartVision,
  analyzeItemContext,
  GEMINI_KEY_STORAGE_KEY,
  syncCategoryTag,
} from '../utils/aiVisionExtractor'
import { InteractiveHubMap } from './InteractiveHubMap'
import { ItemIllustration } from './ItemIllustration'

export type WorkspaceTab = 'lost' | 'found'

export interface LostSubmissionPayload {
  title: string
  category: ItemCategory
  location: string
  timeLost: string
  details: string
  visualKind: ItemVisualKind
  imageDataUrl?: string
  extractedTags: ExtractedTag[]
  reporterName?: string
  reporterContact?: string
  verifiedAccount: boolean
}

export interface FoundSubmissionPayload {
  title: string
  category: ItemCategory
  location: string
  timeFound: string
  privateDetails: string
  visualKind: ItemVisualKind
  imageDataUrl?: string
  extractedTags: ExtractedTag[]
  reporterName?: string
  reporterContact?: string
  verifiedAccount: boolean
}

interface ReportWorkspaceProps {
  activeTab: WorkspaceTab
  onTabChange: (tab: WorkspaceTab) => void
  selectedZone: HubZone
  cases: LostFoundCase[]
  currentUser: TraceUser | null
  onSubmitLost: (payload: LostSubmissionPayload) => void
  onSubmitFound: (payload: FoundSubmissionPayload) => void
}

export const ReportWorkspace: React.FC<ReportWorkspaceProps> = ({
  activeTab,
  onTabChange,
  selectedZone,
  cases,
  currentUser,
  onSubmitLost,
  onSubmitFound,
}) => {
  // Optional Gemini Vision API key in localStorage
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => {
    try {
      return window.localStorage.getItem(GEMINI_KEY_STORAGE_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const [apiKeyDraft, setApiKeyDraft] = useState(geminiApiKey)
  const [showApiPanel, setShowApiPanel] = useState(false)
  const [revealKey, setRevealKey] = useState(false)
  const apiPopoverRef = useRef<HTMLDivElement>(null)

  const zoneLocations = ZONE_LOCATIONS[selectedZone]

  // Reporter identity state (auto-filled with logged-in user's Email and Phone Number)
  const [reporterEmail, setReporterEmail] = useState(currentUser?.email ?? '')
  const [reporterPhone, setReporterPhone] = useState(currentUser?.phone ?? '')

  useEffect(() => {
    if (currentUser) {
      setReporterEmail(currentUser.email)
      setReporterPhone(currentUser.phone)
    } else {
      setReporterEmail('')
      setReporterPhone('')
    }
  }, [currentUser])

  // Lost form state (clean, zero hardcoded Sony defaults)
  const [lostTitle, setLostTitle] = useState('')
  const [lostCategory, setLostCategory] = useState<ItemCategory>('Bags')
  const [lostCategoryManual, setLostCategoryManual] = useState(false)
  const [lostDateTime, setLostDateTime] = useState('Today, 11:30 AM')
  const [lostLocation, setLostLocation] = useState<string>(zoneLocations[0])
  const [lostDetails, setLostDetails] = useState('')
  const [lostVisualKind, setLostVisualKind] = useState<ItemVisualKind>('backpack')
  const [lostImageUrl, setLostImageUrl] = useState<string | undefined>(undefined)
  const [lostFilename, setLostFilename] = useState<string>('')
  const [lostCanvasColor, setLostCanvasColor] = useState<string | undefined>(undefined)
  const [lostScanning, setLostScanning] = useState(false)
  const [lostPresetLocked, setLostPresetLocked] = useState(false)
  const [lostTags, setLostTags] = useState<ExtractedTag[]>([])
  const [lostEngineLabel, setLostEngineLabel] = useState<string>('Smart Vision (Auto)')
  const [lostDragOver, setLostDragOver] = useState(false)
  const [lostFormError, setLostFormError] = useState<string | null>(null)

  // Found form state
  const [foundTitle, setFoundTitle] = useState('')
  const [foundCategory, setFoundCategory] = useState<ItemCategory>('Bags')
  const [foundCategoryManual, setFoundCategoryManual] = useState(false)
  const [foundLocation, setFoundLocation] = useState<string>(zoneLocations[0])
  const [foundDateTime, setFoundDateTime] = useState('Just now')
  const [foundPrivateDetails, setFoundPrivateDetails] = useState('')
  const [foundVisualKind, setFoundVisualKind] = useState<ItemVisualKind>('backpack')
  const [foundImageUrl, setFoundImageUrl] = useState<string | undefined>(undefined)
  const [foundFilename, setFoundFilename] = useState<string>('')
  const [foundCanvasColor, setFoundCanvasColor] = useState<string | undefined>(undefined)
  const [foundScanning, setFoundScanning] = useState(false)
  const [foundPresetLocked, setFoundPresetLocked] = useState(false)
  const [foundTags, setFoundTags] = useState<ExtractedTag[]>([])
  const [foundEngineLabel, setFoundEngineLabel] = useState<string>('Smart Vision (Auto)')
  const [foundDragOver, setFoundDragOver] = useState(false)
  const [foundFormError, setFoundFormError] = useState<string | null>(null)
  const [vaultDepositSuccess, setVaultDepositSuccess] = useState<{
    vaultCode: string
    title: string
  } | null>(null)

  const lostFileInputRef = useRef<HTMLInputElement>(null)
  const foundFileInputRef = useRef<HTMLInputElement>(null)
  const lostTitleRef = useRef<HTMLInputElement>(null)
  const foundTitleRef = useRef<HTMLInputElement>(null)
  const lostTabRef = useRef<HTMLButtonElement>(null)
  const foundTabRef = useRef<HTMLButtonElement>(null)
  const scanTimerRef = useRef<number | null>(null)

  // Automatically sync Lost & Found locations to the newly chosen Hub Zone's first location
  useEffect(() => {
    const defaultLoc = ZONE_LOCATIONS[selectedZone][0]
    setLostLocation(defaultLoc)
    setFoundLocation(defaultLoc)
  }, [selectedZone])

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current)
    }
  }, [])

  // Close API key popover on outside click / Escape
  useEffect(() => {
    if (!showApiPanel) return
    const onDown = (e: MouseEvent) => {
      if (apiPopoverRef.current && !apiPopoverRef.current.contains(e.target as Node)) {
        setShowApiPanel(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowApiPanel(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [showApiPanel])

  // Reactive context extraction whenever Lost title, details, or category changes (unless preset-locked or scanning)
  useEffect(() => {
    if (lostScanning || lostPresetLocked) return
    if (!lostTitle.trim() && !lostDetails.trim() && !lostImageUrl && !lostFilename) {
      setLostTags([])
      return
    }

    const result = analyzeItemContext({
      filename: lostFilename,
      title: lostTitle,
      details: lostDetails,
      selectedCategory: lostCategory,
      categoryManuallyChosen: lostCategoryManual,
      detectedCanvasColor: lostCanvasColor,
    })

    setLostVisualKind(result.visualKind)
    setLostTags(syncCategoryTag(result.extractedTags, lostCategory))
  }, [
    lostTitle,
    lostDetails,
    lostCategory,
    lostCategoryManual,
    lostFilename,
    lostCanvasColor,
    lostImageUrl,
    lostScanning,
    lostPresetLocked,
  ])

  // Reactive context extraction whenever Found title, private notes, or category changes
  useEffect(() => {
    if (foundScanning || foundPresetLocked) return
    if (!foundTitle.trim() && !foundPrivateDetails.trim() && !foundImageUrl && !foundFilename) {
      setFoundTags([])
      return
    }

    const result = analyzeItemContext({
      filename: foundFilename,
      title: foundTitle,
      details: foundPrivateDetails,
      selectedCategory: foundCategory,
      categoryManuallyChosen: foundCategoryManual,
      detectedCanvasColor: foundCanvasColor,
    })

    setFoundVisualKind(result.visualKind)
    setFoundTags(syncCategoryTag(result.extractedTags, foundCategory))
  }, [
    foundTitle,
    foundPrivateDetails,
    foundCategory,
    foundCategoryManual,
    foundFilename,
    foundCanvasColor,
    foundImageUrl,
    foundScanning,
    foundPresetLocked,
  ])

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault()
    const cleaned = apiKeyDraft.trim()
    setGeminiApiKey(cleaned)
    try {
      if (cleaned) {
        window.localStorage.setItem(GEMINI_KEY_STORAGE_KEY, cleaned)
      } else {
        window.localStorage.removeItem(GEMINI_KEY_STORAGE_KEY)
      }
    } catch {
      // Ignore storage quota errors
    }
    setShowApiPanel(false)
  }

  const handleClearApiKey = () => {
    setApiKeyDraft('')
    setGeminiApiKey('')
    try {
      window.localStorage.removeItem(GEMINI_KEY_STORAGE_KEY)
    } catch {
      // Ignore
    }
  }

  // Trigger curated Quick Sample Preset (only when user explicitly clicks a preset chip)
  const triggerSamplePreset = (target: 'lost' | 'found', preset: SampleUploadPreset) => {
    if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current)
    const resolvedLocation = zoneLocations.includes(preset.location)
      ? preset.location
      : zoneLocations[0]

    if (target === 'lost') {
      setLostPresetLocked(true)
      setLostTitle(preset.title)
      setLostCategory(preset.category)
      setLostCategoryManual(true)
      setLostLocation(resolvedLocation)
      setLostDetails(preset.details)
      setLostVisualKind(preset.visualKind)
      setLostImageUrl(undefined)
      setLostFilename('')
      setLostCanvasColor(undefined)
      setLostEngineLabel('Sample Vision Preset')
      setLostScanning(true)
      setLostTags([])
      scanTimerRef.current = window.setTimeout(() => {
        setLostScanning(false)
        setLostTags(preset.tags)
      }, 2000)
    } else {
      setFoundPresetLocked(true)
      setFoundTitle(preset.title)
      setFoundCategory(preset.category)
      setFoundCategoryManual(true)
      setFoundLocation(resolvedLocation)
      setFoundPrivateDetails(preset.privateNote)
      setFoundVisualKind(preset.visualKind)
      setFoundImageUrl(undefined)
      setFoundFilename('')
      setFoundCanvasColor(undefined)
      setFoundEngineLabel('Sample Vision Preset')
      setVaultDepositSuccess(null)
      setFoundScanning(true)
      setFoundTags([])
      scanTimerRef.current = window.setTimeout(() => {
        setFoundScanning(false)
        setFoundTags(preset.tags)
      }, 2000)
    }
  }

  // Real custom image upload: Canvas dominant color + Filename/Title keyword analysis + optional Gemini Vision
  const handleFileSelected = (file: File, target: 'lost' | 'found') => {
    if (!file.type.startsWith('image/')) return
    if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current)

    const reader = new FileReader()
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : undefined
      if (!dataUrl) return

      const minScanDelay = new Promise<void>((resolve) => {
        scanTimerRef.current = window.setTimeout(resolve, 2000)
      })

      if (target === 'lost') {
        setLostPresetLocked(false)
        setLostImageUrl(dataUrl)
        setLostFilename(file.name)
        setLostScanning(true)
        setLostTags([])

        const [analysis] = await Promise.all([
          analyzeImageWithSmartVision({
            dataUrl,
            filename: file.name,
            title: lostTitle,
            details: lostDetails,
            selectedCategory: lostCategory,
            categoryManuallyChosen: lostCategoryManual,
            apiKey: geminiApiKey,
          }),
          minScanDelay,
        ])

        const colorTag = analysis.extractedTags.find((t) => t.label === 'Color')?.value
        if (colorTag) setLostCanvasColor(colorTag)
        if (!lostTitle.trim() && analysis.suggestedTitle) {
          setLostTitle(analysis.suggestedTitle)
        }
        if (!lostCategoryManual) {
          setLostCategory(analysis.suggestedCategory)
        }
        setLostVisualKind(analysis.visualKind)
        setLostEngineLabel(analysis.engineLabel)
        setLostTags(
          syncCategoryTag(
            analysis.extractedTags,
            lostCategoryManual ? lostCategory : analysis.suggestedCategory
          )
        )
        setLostScanning(false)
      } else {
        setFoundPresetLocked(false)
        setVaultDepositSuccess(null)
        setFoundImageUrl(dataUrl)
        setFoundFilename(file.name)
        setFoundScanning(true)
        setFoundTags([])

        const [analysis] = await Promise.all([
          analyzeImageWithSmartVision({
            dataUrl,
            filename: file.name,
            title: foundTitle,
            details: foundPrivateDetails,
            selectedCategory: foundCategory,
            categoryManuallyChosen: foundCategoryManual,
            apiKey: geminiApiKey,
          }),
          minScanDelay,
        ])

        const colorTag = analysis.extractedTags.find((t) => t.label === 'Color')?.value
        if (colorTag) setFoundCanvasColor(colorTag)
        if (!foundTitle.trim() && analysis.suggestedTitle) {
          setFoundTitle(analysis.suggestedTitle)
        }
        if (!foundCategoryManual) {
          setFoundCategory(analysis.suggestedCategory)
        }
        setFoundVisualKind(analysis.visualKind)
        setFoundEngineLabel(analysis.engineLabel)
        setFoundTags(
          syncCategoryTag(
            analysis.extractedTags,
            foundCategoryManual ? foundCategory : analysis.suggestedCategory
          )
        )
        setFoundScanning(false)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const next = activeTab === 'lost' ? 'found' : 'lost'
      onTabChange(next)
      if (next === 'lost') lostTabRef.current?.focus()
      else foundTabRef.current?.focus()
    }
  }

  const handleLostSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!lostTitle.trim()) {
      setLostFormError('Please enter an item title so the Detective Agent can index your search.')
      lostTitleRef.current?.focus()
      return
    }
    setLostFormError(null)
    const syncedTags = syncCategoryTag(lostTags, lostCategory)
    onSubmitLost({
      title: lostTitle.trim(),
      category: lostCategory,
      location: lostLocation,
      timeLost: lostDateTime.trim() || 'Just now',
      details: lostDetails.trim(),
      visualKind: lostVisualKind,
      imageDataUrl: lostImageUrl,
      extractedTags: syncedTags,
      reporterName: currentUser?.name ?? (reporterEmail.trim() || undefined),
      reporterContact:
        [reporterEmail.trim(), reporterPhone.trim()].filter(Boolean).join(' • ') ||
        undefined,
      verifiedAccount: Boolean(currentUser),
    })
  }

  const handleFoundSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!foundTitle.trim() || !foundPrivateDetails.trim()) {
      setFoundFormError(
        'Please include both the item title and at least one Private Verification Detail to protect against false claims.'
      )
      if (!foundTitle.trim()) foundTitleRef.current?.focus()
      return
    }
    setFoundFormError(null)
    const vaultCode = `VAULT-${Math.floor(4500 + Math.random() * 499)}`
    const syncedTags = syncCategoryTag(foundTags, foundCategory)
    onSubmitFound({
      title: foundTitle.trim(),
      category: foundCategory,
      location: foundLocation,
      timeFound: foundDateTime.trim() || 'Just now',
      privateDetails: foundPrivateDetails.trim(),
      visualKind: foundVisualKind,
      imageDataUrl: foundImageUrl,
      extractedTags:
        syncedTags.length > 0
          ? syncedTags
          : [
            { label: 'Category', value: foundCategory },
            { label: 'Zone', value: foundLocation },
            { label: 'Security', value: 'Private Gate Active' },
          ],
      reporterName: currentUser?.name ?? (reporterEmail.trim() || undefined),
      reporterContact:
        [reporterEmail.trim(), reporterPhone.trim()].filter(Boolean).join(' • ') ||
        undefined,
      verifiedAccount: Boolean(currentUser),
    })
    setVaultDepositSuccess({ vaultCode, title: foundTitle.trim() })
  }

  return (
    <section
      id="report-workspace"
      aria-labelledby="workspace-heading"
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 border border-indigo-100">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              AI Intake &amp; Vision Extraction
            </span>

            {/* Subtle Smart Vision / Optional Gemini API Key Engine Pill */}
            <div className="relative" ref={apiPopoverRef}>
              <button
                type="button"
                onClick={() => setShowApiPanel((v) => !v)}
                aria-expanded={showApiPanel}
                aria-haspopup="true"
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${geminiApiKey
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700'
                  }`}
              >
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                {geminiApiKey ? 'AI Engine: Gemini 2.5 Flash' : 'AI Engine: Smart Vision (Auto)'}
              </button>

              <AnimatePresence>
                {showApiPanel && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute left-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/10 z-30"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div className="flex items-center gap-1.5">
                        <KeyRound className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                        <span className="text-xs font-bold text-slate-900">
                          Optional Gemini Vision API Key
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowApiPanel(false)}
                        aria-label="Close AI engine settings"
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <form onSubmit={handleSaveApiKey} className="mt-3 space-y-3">
                      <p className="text-[11px] leading-relaxed text-slate-600">
                        Paste a Gemini API key (<code className="font-mono-tech text-indigo-700">gemini-2.5-flash</code>) to run live multimodal vision analysis on uploaded photos. Without a key, TraceAI automatically uses on-device Canvas color + keyword extraction.
                      </p>

                      <div>
                        <label htmlFor="gemini-api-key" className="block text-[11px] font-semibold text-slate-700">
                          API Key (stored in localStorage only)
                        </label>
                        <div className="mt-1 flex items-center gap-1.5">
                          <input
                            id="gemini-api-key"
                            type={revealKey ? 'text' : 'password'}
                            value={apiKeyDraft}
                            onChange={(e) => setApiKeyDraft(e.target.value)}
                            placeholder="AIza..."
                            autoComplete="off"
                            spellCheck={false}
                            className="flex-1 min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-indigo-500"
                          />
                          <button
                            type="button"
                            onClick={() => setRevealKey((v) => !v)}
                            aria-pressed={revealKey}
                            aria-label={revealKey ? 'Hide API key' : 'Show API key'}
                            className="flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer"
                          >
                            {revealKey ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        {geminiApiKey ? (
                          <button
                            type="button"
                            onClick={handleClearApiKey}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-amber-700 hover:bg-amber-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Clear Key
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">Fallback ready</span>
                        )}
                        <button
                          type="submit"
                          className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          Save Engine Config
                        </button>
                      </div>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <h2
            id="workspace-heading"
            className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl [text-wrap:balance]"
          >
            Report or Deposit an Item
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            Upload any photo or enter an item title to run real color + context attribute extraction.
          </p>
        </div>

        {/* Accessible Tablist — Warm Sunset Coral (Lost) vs Fresh Mint Emerald (Found) */}
        <div
          role="tablist"
          aria-label="Report lost or found item"
          className="inline-flex self-start lg:self-auto rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md p-1.5 shadow-[0_8px_30px_rgba(79,70,229,0.06)]"
        >
          <button
            ref={lostTabRef}
            type="button"
            role="tab"
            id="tab-lost"
            aria-selected={activeTab === 'lost'}
            onClick={() => onTabChange('lost')}
            onKeyDown={handleTabKeyDown}
            className={`relative flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition cursor-pointer ${activeTab === 'lost'
                ? 'text-orange-700'
                : 'text-[#475569] hover:text-[#0F172A]'
              }`}
          >
            {activeTab === 'lost' && (
              <motion.span
                layoutId="reportTabPill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-orange-50 border border-orange-200 border-b-2 border-b-[#F97316] shadow-2xs"
              />
            )}
            <Search
              className={`relative z-10 h-4 w-4 ${activeTab === 'lost' ? 'text-[#F97316]' : ''}`}
              aria-hidden="true"
            />
            <span className="relative z-10">I LOST SOMETHING</span>
          </button>

          <button
            ref={foundTabRef}
            type="button"
            role="tab"
            id="tab-found"
            aria-selected={activeTab === 'found'}
            onClick={() => onTabChange('found')}
            onKeyDown={handleTabKeyDown}
            className={`relative flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition cursor-pointer ${activeTab === 'found'
                ? 'text-emerald-700'
                : 'text-[#475569] hover:text-[#0F172A]'
              }`}
          >
            {activeTab === 'found' && (
              <motion.span
                layoutId="reportTabPill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-emerald-50 border border-emerald-200 border-b-2 border-b-[#10B981] shadow-2xs"
              />
            )}
            <Vault
              className={`relative z-10 h-4 w-4 ${activeTab === 'found' ? 'text-[#10B981]' : ''}`}
              aria-hidden="true"
            />
            <span className="relative z-10">I FOUND SOMETHING</span>
          </button>
        </div>
      </div>

      {/* Tab Panels */}
      <div className="rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md p-5 sm:p-8 shadow-[0_8px_30px_rgba(79,70,229,0.06)]">
        <AnimatePresence mode="wait">
          {activeTab === 'lost' ? (
            <motion.div
              key="panel-lost"
              role="tabpanel"
              aria-labelledby="tab-lost"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              <form onSubmit={handleLostSubmit} noValidate className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Left Column: Visual Photo Uploader + 2s Laser Scan */}
                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <span className="block text-sm font-semibold text-slate-800">
                      Visual AI Fingerprint Scanner
                    </span>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Drop your own photo for live pixel-color &amp; keyword extraction, or try a Quick Sample.
                    </p>
                  </div>

                  {/* Dropzone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault()
                      setLostDragOver(true)
                    }}
                    onDragLeave={() => setLostDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault()
                      setLostDragOver(false)
                      const file = e.dataTransfer.files?.[0]
                      if (file) handleFileSelected(file, 'lost')
                    }}
                    className={`relative overflow-hidden rounded-2xl border-2 border-dashed transition ${lostDragOver
                        ? 'border-indigo-500 bg-indigo-50/70'
                        : 'border-slate-200 bg-slate-50/70 hover:border-indigo-300'
                      }`}
                  >
                    <input
                      ref={lostFileInputRef}
                      type="file"
                      accept="image/*"
                      id="lost-photo-upload"
                      className="visually-hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) handleFileSelected(file, 'lost')
                        e.currentTarget.value = ''
                      }}
                    />

                    {/* Preview area */}
                    <div className="relative h-56 w-full">
                      {!lostImageUrl && !lostPresetLocked && !lostTitle.trim() ? (
                        <button
                          type="button"
                          onClick={() => lostFileInputRef.current?.click()}
                          className="flex h-full w-full flex-col items-center justify-center gap-2.5 p-6 text-center bg-scanner-grid cursor-pointer group"
                        >
                          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-2xs group-hover:scale-105 transition">
                            <UploadCloud className="h-6 w-6" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              Drop item photo here or click to upload
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              Detects real dominant colors, brand clues &amp; category
                            </p>
                          </div>
                        </button>
                      ) : (
                        <ItemIllustration
                          kind={lostVisualKind}
                          imageDataUrl={lostImageUrl}
                          className="h-full w-full"
                          alt={lostTitle || 'Lost item preview'}
                        />
                      )}

                      {/* 2-second Glowing Electric Sky Laser Scan Overlay */}
                      <AnimatePresence>
                        {lostScanning && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 z-20 bg-slate-950/55 backdrop-blur-[1px] flex flex-col items-center justify-center"
                          >
                            <div className="animate-laser-sweep absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#0EA5E9] to-transparent shadow-[0_0_22px_5px_rgba(14,165,233,0.95)]" />
                            <div className="rounded-xl border border-sky-400/50 bg-slate-900/85 px-4 py-2 text-center shadow-lg">
                              <div className="flex items-center justify-center gap-2 text-xs font-bold text-sky-200">
                                <ScanLine className="h-4 w-4 text-[#0EA5E9] animate-pulse" aria-hidden="true" />
                                {geminiApiKey
                                  ? 'Running Gemini 2.5 Flash Vision...'
                                  : 'Sampling Pixel Colors & Context...'}
                              </div>
                              <p className="mt-0.5 font-mono-tech text-[10px] text-slate-300">
                                Dominant Palette • Brand • Category Sync
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {(lostImageUrl || lostPresetLocked || lostTitle.trim()) && (
                        <button
                          type="button"
                          onClick={() => lostFileInputRef.current?.click()}
                          className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-md border border-slate-200 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                        >
                          <UploadCloud className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                          {lostImageUrl ? 'Replace Photo' : 'Upload Photo'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Quick Sample Triggers */}
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Quick Sample Presets:
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {SAMPLE_UPLOAD_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => triggerSamplePreset('lost', preset)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                        >
                          Scan: {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Extracted AI Tags — Crisp Emerald Extraction Badges */}
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                        <Tag className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                        AI Extracted Attributes
                      </span>
                      <span className="font-mono-tech text-[10px] font-bold text-[#047857] bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-full">
                        {lostScanning ? 'SCANNING...' : lostTags.length > 0 ? lostEngineLabel : 'AWAITING INPUT'}
                      </span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5" aria-live="polite">
                      {lostScanning ? (
                        <span className="text-xs text-[#4F46E5] font-mono-tech font-medium">
                          Analyzing dominant colors &amp; item context...
                        </span>
                      ) : lostTags.length === 0 ? (
                        <span className="text-xs text-[#64748B]">
                          Upload a photo or type an item title to extract tags dynamically.
                        </span>
                      ) : (
                        lostTags.map((tag) => (
                          <motion.span
                            key={`${tag.label}-${tag.value}`}
                            initial={{ opacity: 0, scale: 0.92 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs shadow-2xs"
                          >
                            <span className="text-[#64748B]">{tag.label}:</span>
                            <strong className="font-semibold text-[#047857]">{tag.value}</strong>
                          </motion.span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column: Structured Lost Details */}
                <div className="lg:col-span-7 space-y-5">
                  {lostFormError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900"
                    >
                      {lostFormError}
                    </div>
                  )}

                  {/* Auto-filled Reporter Email & Phone Bar */}
                  <div className="rounded-xl border border-indigo-100 bg-[#F8FAFF] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                        <UserCheck className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                        Reporter Contact Details
                      </span>
                      {currentUser && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          <ShieldCheck className="h-3 w-3 text-[#10B981]" aria-hidden="true" />
                          Verified Account ({currentUser.verifiedBadge})
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <label htmlFor="lost-reporter-email" className="visually-hidden">
                          Reporter Email Address
                        </label>
                        <input
                          id="lost-reporter-email"
                          type="email"
                          value={reporterEmail}
                          onChange={(e) => setReporterEmail(e.target.value)}
                          placeholder="Email Address (e.g. name@example.com)"
                          autoComplete="email"
                          className="w-full min-h-[38px] rounded-lg border border-indigo-100 bg-white px-3 text-xs text-[#0F172A] focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label htmlFor="lost-reporter-phone" className="visually-hidden">
                          Reporter Phone Number
                        </label>
                        <input
                          id="lost-reporter-phone"
                          type="tel"
                          value={reporterPhone}
                          onChange={(e) => setReporterPhone(e.target.value)}
                          placeholder="Phone Number (e.g. +91 98765 43210)"
                          autoComplete="tel"
                          className="w-full min-h-[38px] rounded-lg border border-indigo-100 bg-white px-3 text-xs text-[#0F172A] focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label htmlFor="lost-title" className="block text-sm font-semibold text-slate-800">
                        Item Title <span aria-hidden="true" className="text-indigo-600">*</span>
                      </label>
                      <input
                        ref={lostTitleRef}
                        id="lost-title"
                        name="lostTitle"
                        type="text"
                        required
                        value={lostTitle}
                        onChange={(e) => {
                          setLostPresetLocked(false)
                          setLostTitle(e.target.value)
                          if (lostFormError) setLostFormError(null)
                        }}
                        placeholder="e.g. Safari Black & Orange Backpack, Hydro Flask, Dorm Keys..."
                        className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>

                    <div>
                      <label htmlFor="lost-category" className="block text-sm font-semibold text-slate-800">
                        Category
                      </label>
                      <select
                        id="lost-category"
                        name="lostCategory"
                        value={lostCategory}
                        onChange={(e) => {
                          const nextCat = e.target.value as ItemCategory
                          setLostCategoryManual(true)
                          setLostCategory(nextCat)
                          setLostTags((prev) => syncCategoryTag(prev, nextCat))
                        }}
                        className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="lost-time" className="block text-sm font-semibold text-slate-800">
                        Estimated Time / Date Lost
                      </label>
                      <div className="relative mt-1.5">
                        <Calendar
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                          aria-hidden="true"
                        />
                        <input
                          id="lost-time"
                          name="lostDateTime"
                          type="text"
                          value={lostDateTime}
                          onChange={(e) => setLostDateTime(e.target.value)}
                          className="w-full min-h-[46px] rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 text-sm text-slate-900 transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Location Dropdown + Interactive Mini-Map Preview */}
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-start">
                    <div className="xl:col-span-6">
                      <div className="flex items-center justify-between">
                        <label htmlFor="lost-location" className="block text-sm font-semibold text-[#0F172A]">
                          Location / Map Zone ({selectedZone})
                        </label>
                      </div>
                      <select
                        id="lost-location"
                        name="lostLocation"
                        value={lostLocation}
                        onChange={(e) => setLostLocation(e.target.value)}
                        className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-[#0F172A] transition focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-500/20"
                      >
                        {zoneLocations.map((loc) => (
                          <option key={loc} value={loc}>
                            {loc}
                          </option>
                        ))}
                      </select>

                      <div className="mt-2.5 grid grid-cols-2 gap-2">
                        {zoneLocations.map((loc) => {
                          const selected = lostLocation === loc
                          return (
                            <button
                              key={loc}
                              type="button"
                              onClick={() => setLostLocation(loc)}
                              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${selected
                                  ? 'border-[#F59E0B] bg-amber-50 text-[#B45309] shadow-2xs'
                                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-amber-300 hover:bg-white'
                                }`}
                            >
                              <MapPin
                                className={`h-3.5 w-3.5 shrink-0 ${selected ? 'text-[#F59E0B]' : 'text-[#64748B]'
                                  }`}
                                aria-hidden="true"
                              />
                              <span className="truncate">{loc}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="xl:col-span-6">
                      <InteractiveHubMap
                        variant="mini"
                        selectedZone={selectedZone}
                        cases={cases}
                        selectedLocation={lostLocation}
                        onSelectLocation={setLostLocation}
                        miniAccent="amber"
                      />
                    </div>
                  </div>

                  {/* Distinctive Details */}
                  <div>
                    <label htmlFor="lost-details" className="block text-sm font-semibold text-slate-800">
                      Distinctive Details
                    </label>
                    <p id="lost-details-hint" className="text-xs text-slate-500">
                      Mention straps, zippers, scratches, stickers, or contents to improve AI match verification.
                    </p>
                    <textarea
                      id="lost-details"
                      name="lostDetails"
                      rows={3}
                      aria-describedby="lost-details-hint"
                      value={lostDetails}
                      onChange={(e) => {
                        setLostPresetLocked(false)
                        setLostDetails(e.target.value)
                      }}
                      placeholder="e.g. Charcoal black with orange accent straps, front zipper pocket, physics notebook inside..."
                      className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <p className="text-xs text-[#64748B] flex items-center gap-1.5 font-medium">
                      <Shield className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                      Matches require passing the AI Ownership Verification Gate.
                    </p>
                    <button
                      type="submit"
                      className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] cursor-pointer"
                    >
                      <Search className="h-4.5 w-4.5" aria-hidden="true" />
                      Launch AI Detective Search
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          ) : (
            <motion.div
              key="panel-found"
              role="tabpanel"
              aria-labelledby="tab-found"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
            >
              <form onSubmit={handleFoundSubmit} noValidate className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Left Column: Found Image Upload + Tag Extractor */}
                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <span className="block text-sm font-semibold text-slate-800">
                      Vault Photo Intake &amp; AI Tagging
                    </span>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Sensitive landmarks are redacted publicly and used only by the Detective Gate.
                    </p>
                  </div>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault()
                      setFoundDragOver(true)
                    }}
                    onDragLeave={() => setFoundDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault()
                      setFoundDragOver(false)
                      const file = e.dataTransfer.files?.[0]
                      if (file) handleFileSelected(file, 'found')
                    }}
                    className={`relative overflow-hidden rounded-2xl border-2 border-dashed transition ${foundDragOver
                        ? 'border-emerald-500 bg-emerald-50/70'
                        : 'border-slate-200 bg-slate-50/70 hover:border-emerald-400'
                      }`}
                  >
                    <input
                      ref={foundFileInputRef}
                      type="file"
                      accept="image/*"
                      id="found-photo-upload"
                      className="visually-hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) handleFileSelected(file, 'found')
                        e.currentTarget.value = ''
                      }}
                    />

                    <div className="relative h-56 w-full">
                      {!foundImageUrl && !foundPresetLocked && !foundTitle.trim() ? (
                        <button
                          type="button"
                          onClick={() => foundFileInputRef.current?.click()}
                          className="flex h-full w-full flex-col items-center justify-center gap-2.5 p-6 text-center bg-scanner-grid cursor-pointer group"
                        >
                          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-2xs group-hover:scale-105 transition">
                            <UploadCloud className="h-6 w-6" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              Drop found item photo or click to upload
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              Automatic pixel color &amp; metadata indexing
                            </p>
                          </div>
                        </button>
                      ) : (
                        <ItemIllustration
                          kind={foundVisualKind}
                          imageDataUrl={foundImageUrl}
                          variant="found"
                          className="h-full w-full"
                          alt={foundTitle || 'Found item preview'}
                        />
                      )}

                      <AnimatePresence>
                        {foundScanning && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 z-20 bg-emerald-950/55 backdrop-blur-[1px] flex flex-col items-center justify-center"
                          >
                            <div className="animate-laser-sweep absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_20px_4px_rgba(16,185,129,0.9)]" />
                            <div className="rounded-xl border border-emerald-400/50 bg-slate-900/85 px-4 py-2 text-center shadow-lg">
                              <div className="flex items-center justify-center gap-2 text-xs font-bold text-emerald-200">
                                <ScanLine className="h-4 w-4 text-emerald-300 animate-pulse" aria-hidden="true" />
                                {geminiApiKey
                                  ? 'Running Gemini 2.5 Flash Vision...'
                                  : 'Indexing Vault Colors & Attributes...'}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {(foundImageUrl || foundPresetLocked || foundTitle.trim()) && (
                        <button
                          type="button"
                          onClick={() => foundFileInputRef.current?.click()}
                          className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-md border border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
                        >
                          <UploadCloud className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          {foundImageUrl ? 'Replace Photo' : 'Upload Found Photo'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Quick Vault Sample:
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {SAMPLE_UPLOAD_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => triggerSamplePreset('found', preset)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 cursor-pointer"
                        >
                          Load: {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                        <Tag className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        Extracted Vault Metadata
                      </span>
                      <span className="font-mono-tech text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                        {foundScanning ? 'SCANNING...' : foundTags.length > 0 ? foundEngineLabel : 'AWAITING INPUT'}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5" aria-live="polite">
                      {foundScanning ? (
                        <span className="text-xs text-emerald-700 font-mono-tech">
                          Extracting color palette &amp; vault attributes...
                        </span>
                      ) : foundTags.length === 0 ? (
                        <span className="text-xs text-slate-500">
                          Upload a photo or enter item details to generate vault tags.
                        </span>
                      ) : (
                        foundTags.map((tag) => (
                          <span
                            key={`${tag.label}-${tag.value}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs"
                          >
                            <span className="text-slate-500">{tag.label}:</span>
                            <strong className="font-semibold text-emerald-800">{tag.value}</strong>
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column: Found Item Form + PRIVATE Verification Field */}
                <div className="lg:col-span-7 space-y-5">
                  {foundFormError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900"
                    >
                      {foundFormError}
                    </div>
                  )}

                  {/* Auto-filled Finder Email & Phone Bar */}
                  <div className="rounded-xl border border-emerald-100 bg-[#F8FAFF] p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                        <UserCheck className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                        Finder Contact (Vault Receipt)
                      </span>
                      {currentUser && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                          <ShieldCheck className="h-3 w-3 text-[#10B981]" aria-hidden="true" />
                          Verified Account ({currentUser.verifiedBadge})
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <label htmlFor="found-reporter-email" className="visually-hidden">
                          Finder Email Address
                        </label>
                        <input
                          id="found-reporter-email"
                          type="email"
                          value={reporterEmail}
                          onChange={(e) => setReporterEmail(e.target.value)}
                          placeholder="Email Address (e.g. name@example.com)"
                          autoComplete="email"
                          className="w-full min-h-[38px] rounded-lg border border-emerald-100 bg-white px-3 text-xs text-[#0F172A] focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label htmlFor="found-reporter-phone" className="visually-hidden">
                          Finder Phone Number
                        </label>
                        <input
                          id="found-reporter-phone"
                          type="tel"
                          value={reporterPhone}
                          onChange={(e) => setReporterPhone(e.target.value)}
                          placeholder="Phone Number (e.g. +91 98765 43210)"
                          autoComplete="tel"
                          className="w-full min-h-[38px] rounded-lg border border-emerald-100 bg-white px-3 text-xs text-[#0F172A] focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  {vaultDepositSuccess && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      role="status"
                      className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
                    >
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" aria-hidden="true" />
                      <div className="text-xs sm:text-sm">
                        <p className="font-bold">
                          Deposited into Detective Vault ({vaultDepositSuccess.vaultCode})
                        </p>
                        <p className="mt-0.5 text-emerald-800">
                          “{vaultDepositSuccess.title}” is now encrypted and actively cross-matching against lost reports. Private verification notes are hidden from the public feed.
                        </p>
                      </div>
                    </motion.div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label htmlFor="found-title" className="block text-sm font-semibold text-slate-800">
                        Found Item Title <span aria-hidden="true" className="text-emerald-600">*</span>
                      </label>
                      <input
                        ref={foundTitleRef}
                        id="found-title"
                        name="foundTitle"
                        type="text"
                        required
                        value={foundTitle}
                        onChange={(e) => {
                          setFoundPresetLocked(false)
                          setFoundTitle(e.target.value)
                          if (foundFormError) setFoundFormError(null)
                        }}
                        placeholder="e.g. Safari Backpack, Cobalt Hydro Flask, Brass Dorm Keys..."
                        className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </div>

                    <div>
                      <label htmlFor="found-category" className="block text-sm font-semibold text-slate-800">
                        Category
                      </label>
                      <select
                        id="found-category"
                        name="foundCategory"
                        value={foundCategory}
                        onChange={(e) => {
                          const nextCat = e.target.value as ItemCategory
                          setFoundCategoryManual(true)
                          setFoundCategory(nextCat)
                          setFoundTags((prev) => syncCategoryTag(prev, nextCat))
                        }}
                        className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="found-location" className="block text-sm font-semibold text-slate-800">
                        Location Found ({selectedZone})
                      </label>
                      <select
                        id="found-location"
                        name="foundLocation"
                        value={foundLocation}
                        onChange={(e) => setFoundLocation(e.target.value)}
                        className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                      >
                        {zoneLocations.map((loc) => (
                          <option key={loc} value={loc}>
                            {loc}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2 grid grid-cols-1 gap-4 xl:grid-cols-12 items-start">
                      <div className="xl:col-span-6">
                        <span className="text-[11px] font-medium text-[#64748B]">
                          Quick zone pin ({selectedZone}):
                        </span>
                        <div className="mt-1.5 grid grid-cols-2 gap-2">
                          {zoneLocations.map((loc) => {
                            const selected = foundLocation === loc
                            return (
                              <button
                                key={loc}
                                type="button"
                                onClick={() => setFoundLocation(loc)}
                                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${selected
                                    ? 'border-[#10B981] bg-emerald-50 text-[#047857] shadow-2xs'
                                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-emerald-300 hover:bg-white'
                                  }`}
                              >
                                <MapPin
                                  className={`h-3.5 w-3.5 shrink-0 ${selected ? 'text-[#10B981]' : 'text-[#64748B]'
                                    }`}
                                  aria-hidden="true"
                                />
                                <span className="truncate">{loc}</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <div className="xl:col-span-6">
                        <InteractiveHubMap
                          variant="mini"
                          selectedZone={selectedZone}
                          cases={cases}
                          selectedLocation={foundLocation}
                          onSelectLocation={setFoundLocation}
                          miniAccent="emerald"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="found-time" className="block text-sm font-semibold text-slate-800">
                        Date / Time Found
                      </label>
                      <input
                        id="found-time"
                        name="foundDateTime"
                        type="text"
                        value={foundDateTime}
                        onChange={(e) => setFoundDateTime(e.target.value)}
                        className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                      />
                    </div>
                  </div>

                  {/* PRIVATE Verification Details */}
                  <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="found-private-details"
                        className="flex items-center gap-1.5 text-sm font-bold text-slate-900"
                      >
                        <Lock className="h-4 w-4 text-amber-600" aria-hidden="true" />
                        PRIVATE Verification Details
                        <span aria-hidden="true" className="text-amber-600">*</span>
                      </label>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                        <EyeOff className="h-3 w-3" aria-hidden="true" />
                        Hidden from public • AI Detective Only
                      </span>
                    </div>
                    <p id="found-private-hint" className="mt-1 text-xs text-slate-600">
                      Only known to you &amp; the AI Detective. Example: “Orange luggage tag inside front pocket” or “Slight sticker residue on the bottom”.
                    </p>
                    <textarea
                      id="found-private-details"
                      name="foundPrivateDetails"
                      rows={3}
                      required
                      aria-describedby="found-private-hint"
                      value={foundPrivateDetails}
                      onChange={(e) => {
                        setFoundPresetLocked(false)
                        setFoundPrivateDetails(e.target.value)
                        if (foundFormError) setFoundFormError(null)
                      }}
                      placeholder="e.g. Blue spiral notebook inside main pocket and orange carabiner on left strap."
                      className="mt-2 w-full rounded-xl border border-amber-300 bg-white p-3.5 text-sm text-slate-900 transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                    <button
                      type="submit"
                      className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 transition hover:from-emerald-500 hover:to-teal-400 active:scale-[0.98] cursor-pointer"
                    >
                      <Vault className="h-4.5 w-4.5" aria-hidden="true" />
                      Deposit into Detective Vault
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}
