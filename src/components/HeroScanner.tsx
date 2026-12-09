import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Backpack,
  Clock,
  Eye,
  Headphones,
  KeyRound,
  Pause,
  Play,
  Radar,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { ZONE_LOCATIONS } from '../data/mockCases'
import { HubZone } from '../types'

interface HeroScannerProps {
  selectedZone: HubZone
  onReportLost: () => void
  onReportFound: () => void
}

interface ScannerTarget {
  id: string
  name: string
  category: string
  extracted: string
  location: string
  confidence: string
  icon: 'airpods' | 'keys' | 'backpack' | 'bottle'
}

const SCANNER_TARGETS: ScannerTarget[] = [
  {
    id: 'airpods',
    name: 'AirPods Pro Case',
    category: 'Electronics',
    extracted: 'Matte Black',
    location: 'Library Zone 2',
    confidence: '94% Match',
    icon: 'airpods',
  },
  {
    id: 'keys',
    name: 'Dorm Keychain',
    category: 'Keys & Wallets',
    extracted: 'Yellow Duck Charm',
    location: 'Student Center',
    confidence: '97% Match',
    icon: 'keys',
  },
  {
    id: 'backpack',
    name: 'Commuter Backpack',
    category: 'Bags',
    extracted: 'Ballistic Nylon',
    location: 'Library Floor 2',
    confidence: '92% Match',
    icon: 'backpack',
  },
  {
    id: 'bottle',
    name: 'Hydro Flask 32oz',
    category: 'Accessories',
    extracted: 'Cobalt Blue',
    location: 'Sports Field',
    confidence: '89% Match',
    icon: 'bottle',
  },
]

export const HeroScanner: React.FC<HeroScannerProps> = ({
  selectedZone,
  onReportLost,
  onReportFound,
}) => {
  const [activeTargetIndex, setActiveTargetIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (isPaused) return
    const timer = window.setInterval(() => {
      setActiveTargetIndex((prev) => (prev + 1) % SCANNER_TARGETS.length)
    }, 3600)
    return () => window.clearInterval(timer)
  }, [isPaused])

  useEffect(() => {
    const videoEl = videoRef.current
    if (!videoEl) return
    if (isPaused) {
      videoEl.pause()
    } else {
      videoEl.play().catch(() => {
        // Ignore autoplay promise rejection in restricted browsers
      })
    }
  }, [isPaused])

  const activeTarget = SCANNER_TARGETS[activeTargetIndex]
  const activeHubLocations = ZONE_LOCATIONS[selectedZone]
  const activeLocation =
    activeHubLocations[activeTargetIndex % activeHubLocations.length] ?? activeTarget.location

  return (
    <section className="relative overflow-hidden border-b border-indigo-100/80">
      {/* Cheerful Aurora Radial Mesh Glows (Sky-blue, Lavender-indigo, Mint-teal) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-20 h-96 w-96 rounded-full bg-sky-300/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-8 h-[440px] w-[440px] rounded-full bg-indigo-400/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-1/4 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl"
      />

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-14">
        {/* Left Side: Typography, Stat Badges, Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-6 space-y-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-200/80 bg-white/85 backdrop-blur-sm px-3.5 py-1 text-xs font-semibold text-sky-700 shadow-2xs">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0EA5E9] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0EA5E9]" />
            </span>
            Autonomous AI Agent • Active in {selectedZone}
          </div>

          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl lg:text-5xl lg:leading-[1.12] [text-wrap:balance]">
            The Autonomous{' '}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 bg-clip-text text-transparent">
              Lost &amp; Found
            </span>{' '}
            Detective
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[#475569] sm:text-lg [text-wrap:pretty]">
            AI that matches, verifies ownership, and returns lost belongings across campus
            without the hassle.
          </p>

          {/* Stat Badges — Electric Sky, Fresh Mint Emerald, Indigo-Violet */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-xl border border-sky-200/80 bg-sky-50/90 px-3.5 py-2 text-xs font-semibold text-sky-700 shadow-2xs">
              <Clock className="h-4 w-4 text-[#0EA5E9]" aria-hidden="true" />
              <span>Avg. Match Time: 4 mins</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/90 px-3.5 py-2 text-xs font-semibold text-emerald-700 shadow-2xs">
              <Sparkles className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
              <span>98.4% Verified Recovery</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/90 px-3.5 py-2 text-xs font-semibold text-indigo-700 shadow-2xs">
              <ShieldCheck className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span>Autonomous Verification Gate</span>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onReportLost}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] cursor-pointer"
            >
              <Search className="h-4.5 w-4.5" aria-hidden="true" />
              Report Lost Item
            </button>
            <button
              type="button"
              onClick={onReportFound}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 border-emerald-500/80 bg-white/90 backdrop-blur-sm px-6 py-3 text-sm font-bold text-emerald-700 shadow-[0_6px_20px_rgba(16,185,129,0.10)] transition hover:bg-emerald-50 active:scale-[0.98] cursor-pointer"
            >
              <Eye className="h-4.5 w-4.5 text-[#10B981]" aria-hidden="true" />
              Report Found Item
            </button>
          </div>
        </motion.div>

        {/* Right Side: Interactive Detective Scanner Hub */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.08 }}
          className="lg:col-span-6"
        >
          <div className="relative mx-auto max-w-lg rounded-2xl border border-indigo-100/80 bg-white/90 backdrop-blur-md p-5 sm:p-6 shadow-[0_8px_30px_rgba(79,70,229,0.06)] transition hover:shadow-[0_12px_36px_rgba(79,70,229,0.10)]">
            {/* Scanner Card Header */}
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 border border-sky-200/80 text-[#0EA5E9]">
                  <Radar className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold tracking-tight text-[#0F172A]">
                    Detective Scanner Hub
                  </h2>
                  <p className="font-mono-tech text-[11px] font-medium text-[#64748B]">
                    VISION + SPATIAL EMBEDDING PIPELINE
                  </p>
                </div>
              </div>

              {/* Accessible Pause/Play control for continuous animation (WCAG 2.2.2) */}
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-label={isPaused ? 'Resume scanner animation' : 'Pause scanner animation'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-100 bg-[#F8FAFF] px-2.5 py-1 text-[11px] font-semibold text-[#475569] transition hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
              >
                {isPaused ? (
                  <>
                    <Play className="h-3 w-3 text-indigo-600" aria-hidden="true" />
                    Play
                  </>
                ) : (
                  <>
                    <Pause className="h-3 w-3 text-[#475569]" aria-hidden="true" />
                    Pause
                  </>
                )}
              </button>
            </div>

            {/* Sleek Video Scanner Showcase + Interactive Status Badges */}
            <div className="mt-4 space-y-3.5">
              {/* Video Card */}
              <div className="relative rounded-2xl overflow-hidden border border-indigo-100/80 shadow-md bg-slate-900">
                {!videoFailed ? (
                  <div className="relative aspect-[16/10] w-full">
                    <video
                      ref={videoRef}
                      src="/hero-scan.mp4"
                      autoPlay
                      loop
                      muted
                      playsInline
                      aria-hidden="true"
                      onError={() => setVideoFailed(true)}
                      className="h-full w-full object-cover"
                    />
                    {/* Subtle gradient scrim for legible HUD overlays */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-slate-950/30"
                    />

                    {/* Electric Sky Laser Scan Line across video when active */}
                    {!isPaused && (
                      <div
                        aria-hidden="true"
                        className="animate-laser-sweep pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#0EA5E9] to-transparent shadow-[0_0_16px_3px_rgba(14,165,233,0.8)]"
                      />
                    )}

                    {/* Corner Reticle Brackets */}
                    <div aria-hidden="true" className="pointer-events-none absolute inset-3">
                      <span className="absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2 border-sky-400/90 rounded-tl-xs" />
                      <span className="absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2 border-sky-400/90 rounded-tr-xs" />
                      <span className="absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-emerald-400/90 rounded-bl-xs" />
                      <span className="absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2 border-emerald-400/90 rounded-br-xs" />
                    </div>

                    {/* Top HUD Pill */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 backdrop-blur-xs border border-white/15 px-2.5 py-1 text-[10px] font-mono-tech font-semibold text-white">
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 rounded-full ${isPaused ? 'bg-[#F97316]' : 'bg-[#0EA5E9] animate-pulse'
                            }`}
                        />
                        {isPaused ? 'SCANNER PAUSED' : 'LIVE AI VISION SCAN'}
                      </span>
                      <span className="rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 backdrop-blur-xs border border-white/20 px-2.5 py-1 text-[10px] font-mono-tech font-bold text-white">
                        {activeTarget.confidence}
                      </span>
                    </div>

                    {/* Bottom Active Target Caption */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-slate-950/75 backdrop-blur-xs border border-white/15 px-2.5 py-1 text-xs font-semibold text-white">
                        Tracking: <strong className="text-orange-300">{activeTarget.name}</strong>
                      </span>
                      <span className="rounded-lg bg-emerald-950/80 backdrop-blur-xs border border-emerald-400/30 px-2 py-1 font-mono-tech text-[10px] font-semibold text-emerald-300">
                        {selectedZone}
                      </span>
                    </div>
                  </div>
                ) : (
                  /* Clean Radar Fallback if video fails to load */
                  <div className="relative h-[260px] w-full bg-gradient-to-br from-[#F8FAFC] via-indigo-50/40 to-emerald-50/25 bg-scanner-grid flex items-center justify-center">
                    <div className="relative flex h-40 w-40 items-center justify-center">
                      <div className="absolute inset-0 rounded-full border border-indigo-300/90" />
                      <div className="absolute inset-5 rounded-full border border-dashed border-amber-400/80" />
                      <div className="absolute inset-10 rounded-full border border-emerald-400/85" />
                      {!isPaused && (
                        <motion.div
                          className="absolute inset-0 rounded-full border-2 border-[#6366F1]/55"
                          animate={{ scale: [0.45, 1.15], opacity: [0.75, 0] }}
                          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeOut' }}
                        />
                      )}
                      <div
                        className={`absolute inset-1 rounded-full ${isPaused ? '' : 'animate-radar-sweep'
                          }`}
                        style={{
                          background:
                            'conic-gradient(from 0deg, rgba(79,70,229,0.22) 0deg, rgba(16,185,129,0.08) 55deg, transparent 85deg, transparent 360deg)',
                        }}
                      />
                      <div className="relative z-10 flex h-14 w-14 flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white shadow-lg">
                        <Search className="h-5 w-5 text-[#4F46E5]" aria-hidden="true" />
                        <span className="mt-0.5 font-mono-tech text-[9px] font-bold text-[#047857]">
                          {activeTarget.confidence}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Interactive Target Selector Strip */}
              <div className="grid grid-cols-4 gap-2">
                {SCANNER_TARGETS.map((target, idx) => {
                  const isActive = activeTargetIndex === idx
                  return (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => setActiveTargetIndex(idx)}
                      className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-[11px] font-bold transition cursor-pointer ${isActive
                        ? 'border-[#4F46E5] bg-indigo-50/80 text-[#4F46E5] shadow-2xs'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] hover:border-indigo-200 hover:text-[#0F172A]'
                        }`}
                    >
                      {target.icon === 'airpods' && <Headphones className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                      {target.icon === 'keys' && <KeyRound className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" aria-hidden="true" />}
                      {target.icon === 'backpack' && <Backpack className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                      {target.icon === 'bottle' && (
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 fill-none stroke-current text-[#10B981]" strokeWidth={2} aria-hidden="true">
                          <path d="M9 3h6M10 3v3l-2 2v11a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V8l-2-2V3" />
                        </svg>
                      )}
                      <span className="truncate">
                        {target.icon === 'airpods'
                          ? 'AirPods'
                          : target.icon === 'keys'
                            ? 'Keys'
                            : target.icon === 'backpack'
                              ? 'Backpack'
                              : 'Bottle'}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Scanner Status Badges Strip (Electric Sky, Sunset Coral, Mint Emerald) */}
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
                <span className="rounded-lg border border-sky-200 bg-sky-50/90 px-2.5 py-1 font-mono-tech text-[11px] font-medium text-[#475569] shadow-2xs">
                  [Category: <strong className="text-sky-700">{activeTarget.category}</strong>]
                </span>
                <span className="rounded-lg border border-orange-200 bg-orange-50/90 px-2.5 py-1 font-mono-tech text-[11px] font-medium text-[#475569] shadow-2xs">
                  [Extracted: <strong className="text-orange-700">{activeTarget.extracted}</strong>]
                </span>
                <span className="rounded-lg border border-emerald-200 bg-emerald-50/90 px-2.5 py-1 font-mono-tech text-[11px] font-medium text-emerald-700 shadow-2xs">
                  [Location: <strong>{activeLocation}</strong>]
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

