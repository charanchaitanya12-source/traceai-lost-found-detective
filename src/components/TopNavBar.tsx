import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  Bell,
  CheckCircle2,
  ChevronDown,
  LogOut,
  MapPin,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { HUB_ZONES } from '../data/mockCases'
import { HubZone, NotificationAlert, TraceUser } from '../types'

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
  currentUser: TraceUser | null
  onSignOut: () => void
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
  currentUser,
  onSignOut,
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
      if (event.key === 'Escape') {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-indigo-100/80 shadow-[0_8px_30px_rgba(79,70,229,0.05)]">
      {/* Skip link for keyboard accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Slim Single-Line Vibrant Gradient Announcement Ribbon */}
      <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 text-white py-2 px-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 overflow-x-auto whitespace-nowrap">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase backdrop-blur-xs">
              <Sparkles className="h-3 w-3 text-sky-100" aria-hidden="true" />
              30-SEC AGENTIC WALKTHROUGH
            </span>
            <p className="font-medium text-indigo-50">
              <span className="hidden md:inline">
                Report Lost → AI Vision Scan → 94% Match → Ownership Gate → Recovery Pass
              </span>
              <span className="md:hidden">
                Lost → AI Scan → 94% Match → QR Pass
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onStartDemo}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 active:scale-[0.98] cursor-pointer"
          >
            <Play className="h-3 w-3 fill-indigo-600 text-indigo-600" aria-hidden="true" />
            Launch Interactive Demo
          </button>
        </div>
      </div>

      {/* Main Floating Frosted-Glass Hub Bar */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Logo with Scanner Pulse */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25">
            <Search className="h-5 w-5 relative z-10" aria-hidden="true" />
            <motion.span
              aria-hidden="true"
              className="absolute inset-0 rounded-xl border-2 border-sky-300/80"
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
                Trace<span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">AI</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-indigo-100 bg-indigo-50/90 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                The Lost &amp; Found Detective • {currentZoneInfo.subtitle}
              </span>
            </div>
            <p className="text-[11px] font-medium text-[#64748B] sm:hidden">
              Lost &amp; Found Detective • {currentZoneInfo.subtitle}
            </p>
          </div>
        </div>

        {/* Live Counters (Desktop / Tablet) — Cheerful Semantic Pills */}
        <div
          className="hidden xl:flex items-center gap-2 text-xs font-semibold"
          aria-label="Live hub metrics"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/80 bg-orange-50/90 px-3 py-1.5 text-orange-700">
            <span className="h-2 w-2 rounded-full bg-[#F97316] animate-pulse" aria-hidden="true" />
            <strong className="font-bold tabular-nums">{activeCount}</strong>{' '}
            Active Investigations
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-3 py-1.5 text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            <strong className="font-bold tabular-nums">{recoveredCount}</strong>{' '}
            Recovered
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/80 bg-sky-50/90 px-3 py-1.5 text-sky-700">
            <Activity className="h-3.5 w-3.5 text-[#0EA5E9]" aria-hidden="true" />
            <strong className="font-bold tabular-nums">{matchRate}</strong>{' '}
            Match Rate
          </span>
        </div>

        {/* Controls: Zone Selector + Notification Bell */}
        <div className="flex items-center gap-2.5">
          {/* Bordered Hub Switcher */}
          <div className="relative flex items-center">
            <label htmlFor="hub-zone-select" className="visually-hidden">
              Select monitoring zone
            </label>
            <MapPin
              className="pointer-events-none absolute left-3 h-4 w-4 text-indigo-600"
              aria-hidden="true"
            />
            <select
              id="hub-zone-select"
              name="hubZone"
              value={selectedZone}
              onChange={(e) => onSelectZone(e.target.value as HubZone)}
              className="min-h-[40px] appearance-none rounded-xl border border-indigo-100 bg-white/95 pl-9 pr-8 text-xs sm:text-sm font-semibold text-[#0F172A] shadow-2xs transition hover:border-indigo-300 focus:border-indigo-500 cursor-pointer"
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
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-100 bg-white/95 text-[#0F172A] shadow-2xs transition hover:border-indigo-300 hover:text-indigo-600 cursor-pointer"
            >
              <Bell className="h-4.5 w-4.5" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadCount}
                  <span className="absolute inset-0 rounded-full bg-sky-400 animate-ping opacity-60" />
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
                  className="absolute right-0 mt-2 w-80 sm:w-96 origin-top-right rounded-2xl border border-indigo-100/80 bg-white/95 backdrop-blur-xl p-3 shadow-[0_12px_36px_rgba(79,70,229,0.12)] z-50"
                >
                  <div className="flex items-center justify-between border-b border-indigo-50 pb-2.5 px-1">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                      <span className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                        Autonomous Agent Alerts
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      aria-label="Close notifications"
                      className="rounded-lg p-1 text-[#64748B] hover:bg-indigo-50 hover:text-[#0F172A] cursor-pointer"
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
                          className={`group relative rounded-xl border p-2.5 transition ${alert.unread
                              ? 'border-sky-200 bg-sky-50/70'
                              : 'border-indigo-100/80 bg-[#F8FAFF]'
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
                                <span className="inline-flex items-center rounded-md bg-gradient-to-r from-indigo-600 to-violet-600 px-1.5 py-0.5 text-[10px] font-bold text-white font-mono-tech">
                                  {alert.confidence}% MATCH
                                </span>
                                <span className="text-[11px] font-semibold text-[#64748B]">
                                  {alert.timestamp}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-semibold text-[#0F172A] group-hover:text-indigo-700">
                                {alert.message}
                              </p>
                              <span className="mt-1.5 inline-flex items-center text-[11px] font-semibold text-indigo-600">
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

          {/* Compact Logout Icon Button when logged in */}
          {currentUser && (
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Logout"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-100 bg-white/95 text-[#475569] shadow-2xs transition hover:border-orange-200 hover:bg-orange-50 hover:text-[#F97316] cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Compact Mobile/Tablet Metrics Strip */}
      <div className="flex xl:hidden items-center justify-center gap-4 border-t border-indigo-100/70 bg-[#F8FAFF]/90 px-4 py-1.5 text-[11px] font-semibold text-[#475569] overflow-x-auto">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-orange-700">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" aria-hidden="true" />
          <strong className="tabular-nums">{activeCount}</strong> Active Investigations
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-emerald-700">
          <CheckCircle2 className="h-3 w-3 text-[#10B981]" aria-hidden="true" />
          <strong className="tabular-nums">{recoveredCount}</strong> Recovered
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sky-700">
          <Activity className="h-3 w-3 text-[#0EA5E9]" aria-hidden="true" />
          <strong className="tabular-nums">{matchRate}</strong> Match Rate
        </span>
      </div>
    </header>
  )
}

