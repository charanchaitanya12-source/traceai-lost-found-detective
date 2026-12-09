import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  Clock,
  Columns2,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  MapPinned,
  QrCode,
  Radar,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { CATEGORIES } from '../data/mockCases'
import { CaseStatus, HubZone, ItemCategory, LostFoundCase } from '../types'
import { InteractiveHubMap } from './InteractiveHubMap'
import { ItemIllustration } from './ItemIllustration'

type FeedTab = 'all' | 'matches' | 'recovered'
type ViewMode = 'grid' | 'map' | 'split'

interface LiveCasesFeedProps {
  cases: LostFoundCase[]
  selectedZone: HubZone
  onSelectZone?: (zone: HubZone) => void
  onInspectCase: (item: LostFoundCase) => void
}

const STATUS_BADGE_MAP: Record<
  CaseStatus,
  { bg: string; text: string; border: string; dot: string }
> = {
  Investigating: {
    bg: 'bg-amber-50',
    text: 'text-[#B45309]',
    border: 'border-amber-200',
    dot: 'bg-[#F59E0B]',
  },
  'Match Found': {
    bg: 'bg-indigo-50/90',
    text: 'text-[#4F46E5]',
    border: 'border-indigo-200',
    dot: 'bg-[#4F46E5]',
  },
  'Verified Claim': {
    bg: 'bg-emerald-50',
    text: 'text-[#047857]',
    border: 'border-emerald-200',
    dot: 'bg-[#10B981]',
  },
  Recovered: {
    bg: 'bg-slate-100',
    text: 'text-[#475569]',
    border: 'border-[#E2E8F0]',
    dot: 'bg-[#64748B]',
  },
}

export const LiveCasesFeed: React.FC<LiveCasesFeedProps> = ({
  cases,
  selectedZone,
  onSelectZone,
  onInspectCase,
}) => {
  const [feedTab, setFeedTab] = useState<FeedTab>('all')
  const [viewMode, setViewMode] = useState<ViewMode>('split')
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory | 'All'>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [showAllZones, setShowAllZones] = useState(false)
  const [focusedCaseId, setFocusedCaseId] = useState<string | null>('CASE-9842')
  const mapContainerRef = useRef<HTMLDivElement>(null)

  // Focus feed on the newly selected hub when user switches hub selector
  useEffect(() => {
    setShowAllZones(false)
    const firstInZone = cases.find((c) => c.zone === selectedZone)
    setFocusedCaseId(firstInZone?.id ?? null)
  }, [selectedZone])

  const handleLocateOnMap = (item: LostFoundCase) => {
    if (item.zone !== selectedZone) {
      onSelectZone?.(item.zone)
    }
    setFocusedCaseId(item.id)
    if (viewMode === 'grid') {
      setViewMode('split')
    }
    window.setTimeout(() => {
      mapContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 80)
  }

  const filteredCases = useMemo(() => {
    return cases.filter((item) => {
      if (!showAllZones && item.zone !== selectedZone) return false

      if (feedTab === 'matches' && item.status !== 'Match Found' && item.status !== 'Verified Claim') {
        return false
      }
      if (feedTab === 'recovered' && item.status !== 'Recovered') {
        return false
      }
      if (feedTab === 'all' && item.status === 'Recovered') {
        // Keep active feed focused unless searching or viewing recovered, or show active first
        // Let's include all in "All Active Cases" except keep non-recovered items prioritized,
        // actually showing active + recovered or filtering out recovered from "All Active Cases"?
        // Wait: "All Active Cases" implies non-recovered (Investigating, Match Found, Verified Claim),
        // while "Recently Recovered" shows Recovered. Let's include non-recovered in 'all' so tabs feel distinct!
        return false
      }

      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const hay = `${item.title} ${item.location} ${item.category} ${item.description} ${item.id}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [cases, feedTab, selectedCategory, searchQuery, selectedZone, showAllZones])

  const counts = useMemo(() => {
    const zoneScoped = showAllZones ? cases : cases.filter((c) => c.zone === selectedZone)
    return {
      all: zoneScoped.filter((c) => c.status !== 'Recovered').length,
      matches: zoneScoped.filter(
        (c) => c.status === 'Match Found' || c.status === 'Verified Claim'
      ).length,
      recovered: zoneScoped.filter((c) => c.status === 'Recovered').length,
    }
  }, [cases, selectedZone, showAllZones])

  return (
    <section
      id="live-cases-feed"
      aria-labelledby="feed-heading"
      className="mx-auto max-w-7xl px-4 pb-24 pt-4 sm:px-6 lg:px-8"
    >
      {/* Header & Feed Tabs */}
      <div className="flex flex-col gap-4 border-b border-[#E2E8F0] pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-[#B45309] border border-amber-200">
            <span className="h-2 w-2 rounded-full bg-[#F59E0B] animate-pulse" aria-hidden="true" />
            Real-Time Detective Dispatch
          </span>
          <h2
            id="feed-heading"
            className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl [text-wrap:balance]"
          >
            Live Active Cases &amp; Vault Matches
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            Inspect AI confidence breakdowns, complete ownership gates, or track active investigations.
          </p>
        </div>

        {/* Feed Tabs */}
        <div
          role="tablist"
          aria-label="Case feed filter tabs"
          className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)]"
        >
          {(
            [
              { id: 'all', label: 'All Active Cases', count: counts.all },
              { id: 'matches', label: 'Matches Under Review', count: counts.matches },
              { id: 'recovered', label: 'Recently Recovered', count: counts.recovered },
            ] as const
          ).map((tab) => {
            const active = feedTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFeedTab(tab.id)}
                className={`relative shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${active
                    ? 'bg-[#4F46E5] text-white shadow-xs border-b-2 border-indigo-900'
                    : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
                  }`}
              >
                {tab.label}{' '}
                <span
                  className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-mono-tech ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#475569]'
                    }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Search & Filter Chips */}
      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <search className="relative flex-1 max-w-md">
          <label htmlFor="feed-search" className="visually-hidden">
            Search active cases by item, location, or ID
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            id="feed-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search headphones, library, CASE-9842..."
            className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] bg-white pl-10 pr-4 text-sm text-[#0F172A] shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] transition focus:border-[#4F46E5] focus:ring-2 focus:ring-indigo-500/20"
          />
        </search>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Toggle Pill: Grid View | Interactive Map View | Split View */}
          <div
            role="group"
            aria-label="Feed layout view mode"
            className="inline-flex items-center rounded-xl border border-[#E2E8F0] bg-white p-1 shadow-2xs"
          >
            {(
              [
                { id: 'grid', label: 'Grid View', Icon: LayoutGrid },
                { id: 'map', label: 'Interactive Map View', Icon: MapIcon },
                { id: 'split', label: 'Split View', Icon: Columns2 },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = viewMode === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setViewMode(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-[#4F46E5] text-white shadow-2xs'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{label}</span>
                  <span className="sm:hidden">
                    {id === 'grid' ? 'Grid' : id === 'map' ? 'Map' : 'Split'}
                  </span>
                </button>
              )
            })}
          </div>

          {(['All', ...CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${active
                    ? 'bg-[#0F172A] text-white shadow-xs'
                    : 'border border-[#E2E8F0] bg-white text-[#475569] hover:border-indigo-300 hover:text-[#4F46E5]'
                  }`}
              >
                {cat}
              </button>
            )
          })}

          <button
            type="button"
            onClick={() => setShowAllZones((v) => !v)}
            className={`ml-auto rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${showAllZones
                ? 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
                : 'border-indigo-200 bg-indigo-50/80 text-[#4F46E5]'
              }`}
          >
            {showAllZones ? 'All Zones' : `Only ${selectedZone}`}
          </button>
        </div>
      </div>

      {/* Interactive Map / Split / Grid Layout */}
      <div
        className={`mt-6 ${
          viewMode === 'split'
            ? 'grid grid-cols-1 gap-6 lg:grid-cols-12 items-start'
            : 'space-y-6'
        }`}
      >
        {(viewMode === 'map' || viewMode === 'split') && (
          <div
            ref={mapContainerRef}
            className={viewMode === 'split' ? 'lg:col-span-7 lg:sticky lg:top-28' : 'w-full'}
          >
            <InteractiveHubMap
              selectedZone={selectedZone}
              cases={cases}
              focusedCaseId={focusedCaseId}
              onSelectCase={setFocusedCaseId}
              onInspectCase={onInspectCase}
              variant="full"
            />
          </div>
        )}

        {viewMode !== 'map' && (
          <div className={viewMode === 'split' ? 'lg:col-span-5' : 'w-full'}>
            {filteredCases.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <p className="font-display text-base font-bold text-[#0F172A]">
                  No matching cases in this view
                </p>
                <p className="mt-1 text-sm text-[#475569]">
                  Try clearing your search query or switching category filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All')
                    setSearchQuery('')
                    setShowAllZones(true)
                  }}
                  className="mt-4 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white hover:bg-[#4338CA] cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <motion.div
                layout
                className={`grid grid-cols-1 gap-5 ${
                  viewMode === 'split'
                    ? 'sm:grid-cols-2 lg:grid-cols-1'
                    : 'sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                <AnimatePresence mode="popLayout">
                  {filteredCases.map((item, idx) => {
                    const style = STATUS_BADGE_MAP[item.status]
                    const statusLabel =
                      item.status === 'Match Found' && item.matchConfidence
                        ? `${item.matchConfidence}% Match Found`
                        : item.status
                    const isSpotlighted = focusedCaseId === item.id

                    return (
                      <motion.article
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.28, delay: Math.min(idx * 0.03, 0.24) }}
                        className={`group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-6px_rgba(79,70,229,0.12)] ${
                          isSpotlighted
                            ? 'border-[#4F46E5] ring-2 ring-indigo-500/20'
                            : 'border-[#E2E8F0] hover:border-indigo-300'
                        }`}
                      >
                        {/* Visual Photo Header */}
                        <div className="relative h-44 w-full overflow-hidden">
                          <ItemIllustration
                            kind={item.visualKind}
                            imageDataUrl={item.imageDataUrl}
                            className="h-full w-full transition duration-300 group-hover:scale-[1.03]"
                            alt={item.title}
                          />

                          {/* Status Pill */}
                          <span
                            className={`absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-xs backdrop-blur-xs ${style.bg} ${style.text} ${style.border}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
                            {statusLabel}
                          </span>

                          {/* Category Pill */}
                          <span className="absolute top-3 right-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] border border-[#E2E8F0] shadow-2xs backdrop-blur-xs">
                            {item.category}
                          </span>

                          {item.isUserSubmitted && (
                            <span className="absolute bottom-2.5 left-3 rounded-md bg-[#4F46E5] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                              NEW SUBMISSION
                            </span>
                          )}
                        </div>

                        {/* Card Body */}
                        <div className="flex flex-1 flex-col p-4 sm:p-5">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-base font-bold tracking-tight text-[#0F172A] leading-snug">
                              {item.title}
                            </h3>
                            <span className="shrink-0 font-mono-tech text-[11px] font-semibold text-[#64748B]">
                              {item.id}
                            </span>
                          </div>

                          <p className="mt-1.5 text-xs leading-relaxed text-[#475569] line-clamp-2">
                            {item.description}
                          </p>

                          {/* Metadata */}
                          <div className="mt-3 space-y-1.5 text-xs text-[#64748B]">
                            <div className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-[#4F46E5] shrink-0" aria-hidden="true" />
                              <span className="truncate font-semibold text-[#0F172A]">{item.location}</span>
                              <span className="text-[#CBD5E1]">•</span>
                              <span className="text-[11px] font-medium text-[#64748B]">{item.zone}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                              <span>Reported {item.timeReported}</span>
                            </div>
                          </div>

                          {/* Extracted Tags */}
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {item.extractedTags.slice(0, 3).map((tag) => (
                              <span
                                key={`${item.id}-${tag.label}`}
                                className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono-tech text-[10px] font-medium text-[#475569]"
                              >
                                {tag.label}: {tag.value}
                              </span>
                            ))}
                          </div>

                          {/* Footer Actions: Primary Case Action + Locate on Map */}
                          <div className="mt-auto pt-4 flex flex-col gap-2">
                            {item.status === 'Match Found' && (
                              <button
                                type="button"
                                onClick={() => onInspectCase(item)}
                                className="inline-flex w-full min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#4338CA] cursor-pointer"
                              >
                                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                                Verify Ownership ({item.matchConfidence}% Match)
                              </button>
                            )}

                            {item.status === 'Verified Claim' && (
                              <button
                                type="button"
                                onClick={() => onInspectCase(item)}
                                className="inline-flex w-full min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 cursor-pointer"
                              >
                                <QrCode className="h-4 w-4" aria-hidden="true" />
                                Open Secure Recovery Pass
                              </button>
                            )}

                            {item.status === 'Investigating' && (
                              <button
                                type="button"
                                onClick={() => onInspectCase(item)}
                                className="inline-flex w-full min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-bold text-[#B45309] transition hover:bg-amber-100 cursor-pointer"
                              >
                                <Radar className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                                Run AI Vault Cross-Check
                              </button>
                            )}

                            {item.status === 'Recovered' && (
                              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs font-semibold text-[#047857]">
                                <span className="flex items-center gap-1.5">
                                  <CheckCircle2 className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
                                  Returned to Owner
                                </span>
                                <span className="font-mono-tech text-[11px] font-bold">
                                  {item.recoveryCode ?? 'VERIFIED'}
                                </span>
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => handleLocateOnMap(item)}
                              className={`inline-flex w-full min-h-[36px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                isSpotlighted
                                  ? 'border-[#4F46E5] bg-indigo-50/90 text-[#4F46E5]'
                                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-indigo-300 hover:text-[#4F46E5]'
                              }`}
                            >
                              <MapPinned className="h-3.5 w-3.5" aria-hidden="true" />
                              {isSpotlighted ? 'Spotlighted on Map' : 'Locate on Map'}
                            </button>
                          </div>
                        </div>
                      </motion.article>
                    )
                  })}
                </AnimatePresence>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
