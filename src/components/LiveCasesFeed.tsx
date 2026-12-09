import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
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
  feedCommand?: { tab: FeedTab; nonce: number } | null
}

const STATUS_BADGE_MAP: Record<
  CaseStatus,
  { bg: string; text: string; border: string; dot: string }
> = {
  Investigating: {
    bg: 'bg-orange-50/95',
    text: 'text-orange-700',
    border: 'border-orange-200',
    dot: 'bg-[#F97316]',
  },
  'Match Found': {
    bg: 'bg-sky-50/95',
    text: 'text-sky-700',
    border: 'border-sky-200',
    dot: 'bg-[#0EA5E9]',
  },
  'Verified Claim': {
    bg: 'bg-emerald-50/95',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-[#10B981]',
  },
  Recovered: {
    bg: 'bg-emerald-50/80',
    text: 'text-emerald-700',
    border: 'border-emerald-200/80',
    dot: 'bg-[#10B981]',
  },
}

export const LiveCasesFeed: React.FC<LiveCasesFeedProps> = ({
  cases,
  selectedZone,
  onSelectZone,
  onInspectCase,
  feedCommand,
}) => {
  const [feedTab, setFeedTab] = useState<FeedTab>('all')
  const [viewMode, setViewMode] = useState<ViewMode>('split')
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory | 'All'>('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [showAllZones, setShowAllZones] = useState(false)
  const [focusedCaseId, setFocusedCaseId] = useState<string | null>('CASE-9842')
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const carouselTrackRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<Record<string, HTMLElement | null>>({})

  useEffect(() => {
    if (!feedCommand) return
    setFeedTab(feedCommand.tab)
    setShowAllZones(true)
  }, [feedCommand])

  // Focus feed on the newly selected hub when user switches hub selector
  useEffect(() => {
    setShowAllZones(false)
    const firstInZone = cases.find((c) => c.zone === selectedZone)
    setFocusedCaseId(firstInZone?.id ?? null)
  }, [selectedZone])

  const scrollCarouselBy = (direction: 'left' | 'right') => {
    const track = carouselTrackRef.current
    if (!track) return
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const delta = direction === 'left' ? -356 : 356
    track.scrollBy({
      left: delta,
      behavior: prefersReduced ? 'auto' : 'smooth',
    })
  }

  const handleSelectCaseFromMap = (caseId: string | null) => {
    setFocusedCaseId(caseId)
    if (!caseId) return

    const targetCase = cases.find((c) => c.id === caseId)
    if (targetCase) {
      if (targetCase.status === 'Recovered' && feedTab !== 'recovered') {
        setFeedTab('recovered')
      } else if (targetCase.status !== 'Recovered' && feedTab === 'recovered') {
        setFeedTab('all')
      }
      if (selectedCategory !== 'All' && targetCase.category !== selectedCategory) {
        setSelectedCategory('All')
      }
    }

    window.setTimeout(() => {
      const cardEl = cardRefs.current[caseId]
      if (cardEl) {
        const prefersReduced =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        cardEl.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          inline: 'center',
          block: 'nearest',
        })
      }
    }, 60)
  }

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
      <div className="flex flex-col gap-4 border-b border-indigo-100/80 pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700 border border-orange-200/80">
            <span className="h-2 w-2 rounded-full bg-[#F97316] animate-pulse" aria-hidden="true" />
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
          className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md p-1.5 shadow-[0_8px_30px_rgba(79,70,229,0.06)]"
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
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm border-b-2 border-indigo-800'
                    : 'text-[#475569] hover:bg-indigo-50/60 hover:text-[#0F172A]'
                  }`}
              >
                {tab.label}{' '}
                <span
                  className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-mono-tech ${active ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-700'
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
            className="w-full min-h-[44px] rounded-xl border border-indigo-100/90 bg-white/90 backdrop-blur-sm pl-10 pr-4 text-sm text-[#0F172A] shadow-[0_8px_30px_rgba(79,70,229,0.05)] transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
        </search>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Toggle Pill: Grid View | Interactive Map View | Split View */}
          <div
            role="group"
            aria-label="Feed layout view mode"
            className="inline-flex items-center rounded-xl border border-indigo-100/80 bg-white/90 backdrop-blur-sm p-1 shadow-2xs"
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
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-indigo-50/50'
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
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                    : 'border border-indigo-100/90 bg-white/90 text-[#475569] hover:border-indigo-300 hover:text-indigo-700'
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

      {/* Interactive Map on Top + Compact Horizontal Item Carousel Below */}
      <div className="mt-5 space-y-5">
        {(viewMode === 'map' || viewMode === 'split') && (
          <div ref={mapContainerRef} className="w-full">
            <InteractiveHubMap
              selectedZone={selectedZone}
              cases={cases}
              focusedCaseId={focusedCaseId}
              onSelectCase={handleSelectCaseFromMap}
              onInspectCase={onInspectCase}
              variant="full"
            />
          </div>
        )}

        {viewMode !== 'map' && (
          <div className="w-full" role="region" aria-roledescription="carousel" aria-label="Active cases carousel">
            {/* Carousel Controls Bar */}
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                  Case Feed ({filteredCases.length})
                </span>
                <span className="hidden sm:inline text-xs text-[#64748B]">
                  • Scroll horizontally or click any map pin above to spotlight
                </span>
              </div>

              {filteredCases.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollCarouselBy('left')}
                    aria-label="Scroll cases left"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#0F172A] shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50/80 hover:text-[#4F46E5] active:scale-95 touch-manipulation cursor-pointer"
                  >
                    <ChevronLeft className="h-4.5 w-4.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollCarouselBy('right')}
                    aria-label="Scroll cases right"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#0F172A] shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50/80 hover:text-[#4F46E5] active:scale-95 touch-manipulation cursor-pointer"
                  >
                    <ChevronRight className="h-4.5 w-4.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            {filteredCases.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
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
              <div
                ref={carouselTrackRef}
                tabIndex={0}
                role="group"
                aria-label="Lost and found item cards"
                className="flex flex-row overflow-x-auto snap-x snap-mandatory gap-4 pb-2 overscroll-x-contain touch-pan-x"
              >
                <AnimatePresence mode="popLayout">
                  {filteredCases.map((item, idx) => {
                    const style = STATUS_BADGE_MAP[item.status]
                    const statusLabel =
                      item.status === 'Match Found' && item.matchConfidence
                        ? `${item.matchConfidence}% Match`
                        : item.status
                    const isSpotlighted = focusedCaseId === item.id

                    return (
                      <motion.article
                        key={item.id}
                        ref={(el) => {
                          cardRefs.current[item.id] = el
                        }}
                        role="group"
                        aria-roledescription="slide"
                        aria-label={`${idx + 1} of ${filteredCases.length}: ${item.title}`}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.24, delay: Math.min(idx * 0.03, 0.2) }}
                        className={`group flex flex-col min-w-[320px] max-w-[350px] shrink-0 snap-start overflow-hidden rounded-2xl border bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(79,70,229,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_34px_rgba(79,70,229,0.12)] ${
                          isSpotlighted
                            ? 'border-indigo-500 ring-2 ring-indigo-500/25'
                            : 'border-indigo-100/80 hover:border-indigo-300'
                        }`}
                      >
                        {/* Compact Header Banner (h-24) */}
                        <div className="relative h-24 w-full overflow-hidden">
                          <ItemIllustration
                            kind={item.visualKind}
                            imageDataUrl={item.imageDataUrl}
                            className="h-full w-full transition duration-300 group-hover:scale-[1.03]"
                            alt={item.title}
                          />

                          {/* Status Pill */}
                          <span
                            className={`absolute top-2 left-2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shadow-xs backdrop-blur-xs ${style.bg} ${style.text} ${style.border}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
                            {statusLabel}
                          </span>

                          {/* Category Pill */}
                          <span className="absolute top-2 right-2 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#0F172A] border border-[#E2E8F0] shadow-2xs backdrop-blur-xs">
                            {item.category}
                          </span>

                          {item.isUserSubmitted && (
                            <span className="absolute bottom-1.5 left-2 rounded bg-[#4F46E5] px-1.5 py-0.5 text-[9px] font-bold text-white shadow-xs">
                              NEW
                            </span>
                          )}
                          {item.verifiedAccount && (
                            <span className="absolute bottom-1.5 right-2 inline-flex items-center gap-0.5 rounded-full border border-emerald-200 bg-emerald-50/95 px-2 py-0.5 text-[9px] font-bold text-emerald-700 shadow-xs">
                              <CheckCircle2 className="h-2.5 w-2.5 text-[#10B981]" aria-hidden="true" />
                              Verified Account
                            </span>
                          )}
                        </div>

                        {/* Compact Card Body */}
                        <div className="flex flex-1 flex-col p-3.5">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="truncate font-display text-sm font-bold tracking-tight text-[#0F172A]">
                              {item.title}
                            </h3>
                            <span className="shrink-0 font-mono-tech text-[10px] font-semibold text-[#64748B]">
                              {item.id}
                            </span>
                          </div>

                          <p className="mt-1 text-xs leading-snug text-[#475569] line-clamp-2">
                            {item.description}
                          </p>

                          {/* Compact Metadata Pills */}
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-semibold text-[#0F172A] max-w-[195px]">
                              <MapPin className="h-3 w-3 text-[#4F46E5] shrink-0" aria-hidden="true" />
                              <span className="truncate">{item.location}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[#64748B]">
                              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                              {item.timeReported}
                            </span>
                          </div>

                          {/* Compact Extracted Tag Chips */}
                          <div className="mt-2 flex flex-wrap gap-1">
                            {item.extractedTags.slice(0, 2).map((tag) => (
                              <span
                                key={`${item.id}-${tag.label}`}
                                className="rounded bg-slate-100 px-1.5 py-0.5 font-mono-tech text-[10px] font-medium text-[#475569]"
                              >
                                {tag.label}: {tag.value}
                              </span>
                            ))}
                          </div>

                          {/* Side-by-Side Footer Actions */}
                          <div className="mt-auto pt-3 flex items-center gap-2">
                            {item.status === 'Match Found' && (
                              <button
                                type="button"
                                onClick={() => onInspectCase(item)}
                                className="inline-flex flex-1 min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-bold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-violet-500 cursor-pointer"
                              >
                                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                Verify Ownership
                              </button>
                            )}

                            {item.status === 'Verified Claim' && (
                              <button
                                type="button"
                                onClick={() => onInspectCase(item)}
                                className="inline-flex flex-1 min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 px-3 py-1.5 text-xs font-bold text-white shadow-md shadow-emerald-500/20 transition hover:from-emerald-500 hover:to-teal-400 cursor-pointer"
                              >
                                <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                Recovery Pass
                              </button>
                            )}

                            {item.status === 'Investigating' && (
                              <button
                                type="button"
                                onClick={() => onInspectCase(item)}
                                className="inline-flex flex-1 min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 transition hover:bg-sky-100 cursor-pointer"
                              >
                                <Radar className="h-3.5 w-3.5 shrink-0 text-[#0EA5E9]" aria-hidden="true" />
                                Vault Check
                              </button>
                            )}

                            {item.status === 'Recovered' && (
                              <div className="flex flex-1 min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-2.5 py-1.5 text-xs font-semibold text-[#047857]">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981] shrink-0" aria-hidden="true" />
                                Recovered
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => handleLocateOnMap(item)}
                              aria-label={`Locate ${item.title} on map`}
                              className={`inline-flex shrink-0 min-h-[38px] items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                isSpotlighted
                                  ? 'border-[#4F46E5] bg-indigo-50/90 text-[#4F46E5]'
                                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-indigo-300 hover:text-[#4F46E5]'
                              }`}
                            >
                              <MapPinned className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              Locate
                            </button>
                          </div>
                        </div>
                      </motion.article>
                    )
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
