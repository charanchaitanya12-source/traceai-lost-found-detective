import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  Bell,
  CheckCircle2,
  ChevronDown,
  MapPin,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { HUB_ZONES } from '../data/mockCases'
import { HubZone, NotificationAlert } from '../types'

interface TopNavBarProps {
  selectedZone: HubZone
  onSelectZone: (zone: HubZone) => void
  activeCount: number
  recoveredCount: number
  matchRate: string
  notifications: NotificationAlert[]
  onNotificationClick: (alert: NotificationAlert) => void
  onDismissNotification: (id: string) => void
  onStartDemo: () => void
}

export const TopNavBar: React.FC<TopNavBarProps> = ({
  selectedZone,
  onSelectZone,
  activeCount,
  recoveredCount,
  matchRate,
  notifications,
  onNotificationClick,
  onDismissNotification,
  onStartDemo,
}) => {
  const [notifOpen, setNotifOpen] = useState(false)
  const notifContainerRef = useRef<HTMLDivElement>(null)

  const currentZoneInfo = HUB_ZONES.find((z) => z.id === selectedZone) ?? HUB_ZONES[0]
  const unreadCount = notifications.filter((n) => n.unread).length

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotifOpen(false)
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-md shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)]">
      {/* Skip link for keyboard accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Prominent Interactive Demo / Walkthrough Trigger Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white border-b border-indigo-900/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-amber-300 uppercase">
              <Sparkles className="h-3 w-3 text-[#F59E0B]" aria-hidden="true" />
              30-Sec Agentic Walkthrough
            </span>
            <p className="font-medium text-slate-200">
              See the full autonomous loop:{' '}
              <span className="hidden md:inline text-white font-semibold">
                Report Lost Item <span className="text-amber-400">→</span> AI Vision Scan <span className="text-amber-400">→</span> 94% Match <span className="text-amber-400">→</span> Ownership Gate <span className="text-emerald-400">→</span> Recovery Pass
              </span>
              <span className="md:hidden text-white font-semibold">
                AI Scan → 94% Match → Verification Gate → QR Pass
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onStartDemo}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B] px-3.5 py-1 text-xs font-extrabold text-slate-950 shadow-sm transition hover:bg-amber-400 active:scale-[0.98] cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-slate-950 text-slate-950" aria-hidden="true" />
            Launch Interactive Demo
          </button>
        </div>
      </div>

      {/* Main Hub Bar */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Logo with Scanner Pulse */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#4F46E5] text-white shadow-sm shadow-indigo-600/25">
            <Search className="h-5 w-5 relative z-10" aria-hidden="true" />
            <motion.span
              aria-hidden="true"
              className="absolute inset-0 rounded-xl border-2 border-[#6366F1]"
              animate={{ scale: [1, 1.25, 1.35], opacity: [0.65, 0.25, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
            />
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#10B981] ring-2 ring-white"
            />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-xl font-extrabold tracking-tight text-[#0F172A]">
                Trace<span className="text-[#4F46E5]">AI</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#4F46E5]">
                The Lost &amp; Found Detective • {currentZoneInfo.subtitle}
              </span>
            </div>
            <p className="text-[11px] font-medium text-[#64748B] sm:hidden">
              Lost &amp; Found Detective • {currentZoneInfo.subtitle}
            </p>
          </div>
        </div>

        {/* Live Counters (Desktop / Tablet) — Multi-color Semantic Accents */}
        <div
          className="hidden xl:flex items-center gap-2 text-xs font-semibold"
          aria-label="Live hub metrics"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[#B45309]">
            <span className="h-2 w-2 rounded-full bg-[#F59E0B] animate-pulse" aria-hidden="true" />
            <strong className="font-bold tabular-nums">{activeCount}</strong>{' '}
            Active Investigations
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[#047857]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            <strong className="font-bold tabular-nums">{recoveredCount}</strong>{' '}
            Recovered
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/80 px-3 py-1.5 text-[#4F46E5]">
            <Activity className="h-3.5 w-3.5 text-[#6366F1]" aria-hidden="true" />
            <strong className="font-bold tabular-nums">{matchRate}</strong>{' '}
            Match Rate
          </span>
        </div>

        {/* Controls: Zone Selector + Notification Bell */}
        <div className="flex items-center gap-2.5">
          {/* Zone Selector Dropdown */}
          <div className="relative flex items-center">
            <label htmlFor="hub-zone-select" className="visually-hidden">
              Select monitoring zone
            </label>
            <MapPin
              className="pointer-events-none absolute left-3 h-4 w-4 text-[#4F46E5]"
              aria-hidden="true"
            />
            <select
              id="hub-zone-select"
              name="hubZone"
              value={selectedZone}
              onChange={(e) => onSelectZone(e.target.value as HubZone)}
              className="min-h-[40px] appearance-none rounded-xl border border-[#E2E8F0] bg-white pl-9 pr-8 text-xs sm:text-sm font-semibold text-[#0F172A] shadow-2xs transition hover:border-indigo-300 focus:border-[#4F46E5] cursor-pointer"
            >
              {HUB_ZONES.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 h-4 w-4 text-[#64748B]"
              aria-hidden="true"
            />
          </div>

          {/* Notification Bell with Pulsing Dot */}
          <div className="relative" ref={notifContainerRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-expanded={notifOpen}
              aria-haspopup="true"
              aria-label={`Autonomous match alerts (${unreadCount} unread)`}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] shadow-2xs transition hover:border-indigo-300 hover:text-[#4F46E5] cursor-pointer"
            >
              <Bell className="h-4.5 w-4.5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#4F46E5] px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadCount}
                  <span className="absolute inset-0 rounded-full bg-[#6366F1] animate-ping opacity-60" />
                </span>
              )}
            </button>

            <AnimatePresence>
              {notifOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 mt-2 w-80 sm:w-96 origin-top-right rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-[0_10px_30px_-5px_rgba(15,23,42,0.12)] z-50"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 px-1">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
                      <span className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                        Autonomous Agent Alerts
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      aria-label="Close notifications"
                      className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-2 space-y-2 max-h-80 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[#64748B]">
                        All autonomous match alerts reviewed.
                      </p>
                    ) : (
                      notifications.map((alert) => (
                        <div
                          key={alert.id}
                          className={`group relative rounded-xl border p-2.5 transition ${
                            alert.unread
                              ? 'border-indigo-200 bg-indigo-50/80'
                              : 'border-[#E2E8F0] bg-[#F8FAFC]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setNotifOpen(false)
                                onNotificationClick(alert)
                              }}
                              className="text-left flex-1 cursor-pointer"
                            >
                              <div className="flex items-center gap-1.5">
                                <span className="inline-flex items-center rounded-md bg-[#4F46E5] px-1.5 py-0.5 text-[10px] font-bold text-white font-mono-tech">
                                  {alert.confidence}% MATCH
                                </span>
                                <span className="text-[11px] font-semibold text-[#64748B]">
                                  {alert.timestamp}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-semibold text-[#0F172A] group-hover:text-[#4F46E5]">
                                {alert.message}
                              </p>
                              <span className="mt-1.5 inline-flex items-center text-[11px] font-semibold text-[#4F46E5]">
                                Open Verification Gate →
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDismissNotification(alert.id)}
                              aria-label={`Dismiss notification: ${alert.title}`}
                              className="rounded-md p-1 text-[#64748B] hover:bg-white hover:text-[#0F172A] cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Compact Mobile/Tablet Metrics Strip */}
      <div className="flex xl:hidden items-center justify-center gap-4 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-1.5 text-[11px] font-semibold text-[#475569] overflow-x-auto">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[#B45309]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" aria-hidden="true" />
          <strong className="tabular-nums">{activeCount}</strong> Active Investigations
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[#047857]">
          <CheckCircle2 className="h-3 w-3 text-[#10B981]" aria-hidden="true" />
          <strong className="tabular-nums">{recoveredCount}</strong> Recovered
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[#4F46E5]">
          <Activity className="h-3 w-3 text-[#6366F1]" aria-hidden="true" />
          <strong className="tabular-nums">{matchRate}</strong> Match Rate
        </span>
      </div>
    </header>
  )
}

