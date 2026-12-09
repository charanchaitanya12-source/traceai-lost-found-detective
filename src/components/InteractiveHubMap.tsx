import React, { useMemo } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Radar,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { HUB_ZONES, ZONE_LOCATIONS } from '../data/mockCases'
import { HubZone, LostFoundCase } from '../types'
import { ItemIllustration } from './ItemIllustration'

interface ZoneLayoutNode {
  name: string
  code: string
  x: number // center percentage 0-100
  y: number // center percentage 0-100
  w: number // width percentage
  h: number // height percentage
}

const HUB_LAYOUTS: Record<HubZone, ZoneLayoutNode[]> = {
  'Campus Hub': [
    { name: 'Library', code: 'A1', x: 21, y: 27, w: 22, h: 22 },
    { name: 'Student Center', code: 'C1', x: 51, y: 24, w: 24, h: 20 },
    { name: 'Science Labs', code: 'E1', x: 81, y: 28, w: 22, h: 22 },
    { name: 'Cafeteria', code: 'A3', x: 22, y: 73, w: 22, h: 20 },
    { name: 'Sports Field', code: 'C3', x: 52, y: 75, w: 24, h: 22 },
    { name: 'Auditorium', code: 'E3', x: 81, y: 72, w: 21, h: 20 },
  ],
  'City Transit': [
    { name: 'Central Metro Station', code: 'M1', x: 22, y: 26, w: 25, h: 20 },
    { name: 'Platform 2 - Blue Line', code: 'P2', x: 52, y: 25, w: 25, h: 19 },
    { name: 'Express Bus Terminal', code: 'T3', x: 82, y: 27, w: 23, h: 20 },
    { name: 'Ticket Concourse', code: 'C1', x: 22, y: 73, w: 23, h: 20 },
    { name: 'Westside Parking Hub', code: 'W4', x: 52, y: 75, w: 24, h: 20 },
    { name: 'Airport Shuttle Bay', code: 'A6', x: 82, y: 72, w: 23, h: 20 },
  ],
  'Public Arena': [
    { name: 'Main Gate Entrance', code: 'G1', x: 18, y: 50, w: 21, h: 24 },
    { name: 'North Concourse', code: 'N2', x: 49, y: 22, w: 26, h: 19 },
    { name: 'Section B Bleachers', code: 'SB', x: 50, y: 50, w: 25, h: 21 },
    { name: 'Food Court Plaza', code: 'FC', x: 49, y: 78, w: 26, h: 19 },
    { name: 'VIP Lounge', code: 'VP', x: 81, y: 29, w: 22, h: 21 },
    { name: 'East Exit Gate', code: 'E4', x: 81, y: 71, w: 22, h: 21 },
  ],
}

const PIN_OFFSETS: [number, number][] = [
  [0, 0],
  [-4.2, -3.4],
  [4.4, -3.2],
  [-4.0, 3.6],
  [4.2, 3.6],
  [0, -5.2],
]

function resolveZoneName(locationText: string, zone: HubZone): string {
  const candidates = ZONE_LOCATIONS[zone]
  const lower = locationText.toLowerCase()
  const exact = candidates.find((loc) => lower.includes(loc.toLowerCase()))
  return exact ?? candidates[0]
}

interface PlottedPin {
  item: LostFoundCase
  zoneName: string
  x: number
  y: number
  isLost: boolean
  isMatched: boolean
  isVerified: boolean
}

interface InteractiveHubMapProps {
  selectedZone: HubZone
  cases?: LostFoundCase[]
  focusedCaseId?: string | null
  onSelectCase?: (caseId: string | null) => void
  onInspectCase?: (item: LostFoundCase) => void
  // Mini-map mode props for ReportWorkspace
  variant?: 'full' | 'mini'
  selectedLocation?: string
  onSelectLocation?: (location: string) => void
  miniAccent?: 'amber' | 'emerald'
}

export const InteractiveHubMap: React.FC<InteractiveHubMapProps> = ({
  selectedZone,
  cases = [],
  focusedCaseId = null,
  onSelectCase,
  onInspectCase,
  variant = 'full',
  selectedLocation,
  onSelectLocation,
  miniAccent = 'amber',
}) => {
  const layoutNodes = HUB_LAYOUTS[selectedZone]
  const zoneInfo = HUB_ZONES.find((z) => z.id === selectedZone) ?? HUB_ZONES[0]

  // Plot all zone-scoped cases with non-overlapping spiral offsets
  const plottedPins = useMemo<PlottedPin[]>(() => {
    const zoneCases = cases.filter((c) => c.zone === selectedZone)
    const countPerZone = new Map<string, number>()

    return zoneCases.map((item) => {
      const zoneName = resolveZoneName(item.location, selectedZone)
      const node = layoutNodes.find((n) => n.name === zoneName) ?? layoutNodes[0]
      const indexInZone = countPerZone.get(zoneName) ?? 0
      countPerZone.set(zoneName, indexInZone + 1)

      const [dx, dy] = PIN_OFFSETS[indexInZone % PIN_OFFSETS.length]
      return {
        item,
        zoneName,
        x: Math.max(8, Math.min(92, node.x + dx)),
        y: Math.max(10, Math.min(90, node.y + dy)),
        isLost: item.status === 'Investigating',
        isMatched: item.status === 'Match Found',
        isVerified: item.status === 'Verified Claim' || item.status === 'Recovered',
      }
    })
  }, [cases, selectedZone, layoutNodes])

  const focusedPin = useMemo(
    () => plottedPins.find((p) => p.item.id === focusedCaseId) ?? null,
    [plottedPins, focusedCaseId]
  )

  // Compute dashed counterpart connection if focused item has a matched counterpart
  const matchConnection = useMemo(() => {
    if (!focusedPin?.item.matchBreakdown) return null
    const matchedZoneName = resolveZoneName(
      focusedPin.item.matchBreakdown.matchedLocation,
      selectedZone
    )
    const targetNode =
      layoutNodes.find((n) => n.name === matchedZoneName) ?? layoutNodes[0]

    // If match is in the same zone, connect to the Hub's central Security / Vault node
    const sameZone = matchedZoneName === focusedPin.zoneName
    const targetX = sameZone ? 37 : targetNode.x
    const targetY = sameZone ? 49 : targetNode.y

    return {
      x1: focusedPin.x,
      y1: focusedPin.y,
      x2: targetX,
      y2: targetY,
      label: sameZone ? zoneInfo.pickupDesk : matchedZoneName,
      confidence: focusedPin.item.matchBreakdown.overall,
    }
  }, [focusedPin, layoutNodes, selectedZone, zoneInfo.pickupDesk])

  // ==================== COMPACT MINI-MAP VARIANT (ReportWorkspace) ====================
  if (variant === 'mini') {
    const isAmber = miniAccent === 'amber'
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 shadow-2xs">
        <div className="mb-2 flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#0F172A]">
            <Compass className="h-3.5 w-3.5 text-[#4F46E5]" aria-hidden="true" />
            Interactive Zone Floorplan ({selectedZone})
          </span>
          <span className="font-mono-tech text-[10px] font-semibold text-[#64748B]">
            Click a building to pin
          </span>
        </div>

        <div className="relative h-48 w-full overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
          <MapBackdropSvg zone={selectedZone} nodes={layoutNodes} compact />

          {/* Clickable Zone Buildings */}
          {layoutNodes.map((node) => {
            const active = selectedLocation === node.name
            return (
              <button
                key={node.name}
                type="button"
                onClick={() => onSelectLocation?.(node.name)}
                style={{
                  left: `${node.x}%`,
                  top: `${node.y}%`,
                  width: `${node.w}%`,
                  height: `${node.h}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-lg border px-1.5 py-1 flex flex-col items-center justify-center text-center transition cursor-pointer ${
                  active
                    ? isAmber
                      ? 'border-[#F59E0B] bg-amber-50/95 text-[#B45309] ring-2 ring-amber-500/25 shadow-sm z-10'
                      : 'border-[#10B981] bg-emerald-50/95 text-[#047857] ring-2 ring-emerald-500/25 shadow-sm z-10'
                    : 'border-[#E2E8F0] bg-white/90 text-[#475569] hover:border-indigo-300 hover:bg-indigo-50/40'
                }`}
              >
                <span className="font-mono-tech text-[9px] font-bold opacity-70">
                  {node.code}
                </span>
                <span className="text-[10px] font-bold leading-tight line-clamp-2">
                  {node.name}
                </span>

                {active && (
                  <motion.span
                    key={`mini-pin-${node.name}`}
                    initial={{ scale: 0.4, y: -10, opacity: 0 }}
                    animate={{ scale: 1, y: 0, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                    className={`absolute -top-2.5 right-1 flex h-5 w-5 items-center justify-center rounded-full text-white shadow-md ${
                      isAmber ? 'bg-[#F59E0B]' : 'bg-[#10B981]'
                    }`}
                  >
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                  </motion.span>
                )}
              </button>
            )
          })}

          {/* Recent Live Pins Dropped in This Hub */}
          {plottedPins.slice(0, 4).map((pin) => (
            <span
              key={`mini-live-${pin.item.id}`}
              title={`${pin.item.title} (${pin.item.status})`}
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-2 w-2 rounded-full ring-2 ring-white ${
                pin.isLost ? 'bg-[#F59E0B]' : 'bg-[#4F46E5]'
              }`}
            />
          ))}
        </div>
      </div>
    )
  }

  // ==================== FULL INTERACTIVE DETECTIVE SPATIAL MAP ====================
  return (
    <div className="rounded-3xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)]">
      {/* Map Header & Legend */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50/80 border border-indigo-200 text-[#4F46E5]">
            <Compass className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold tracking-tight text-[#0F172A]">
              Live Detective Spatial Map • {selectedZone}
            </h3>
            <p className="text-[11px] font-medium text-[#64748B]">
              Click any pulsing pin to inspect case details or trace match vectors
            </p>
          </div>
        </div>

        {/* Pin Legend */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[#B45309]">
            <span className="h-2 w-2 rounded-full bg-[#F59E0B]" aria-hidden="true" />
            Lost / Investigating
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50/80 px-2.5 py-1 text-[#4F46E5]">
            <span className="h-2 w-2 rounded-full bg-[#4F46E5]" aria-hidden="true" />
            AI Match Found
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[#047857]">
            <span className="h-2 w-2 rounded-full bg-[#10B981]" aria-hidden="true" />
            Verified / Vault
          </span>
        </div>
      </div>

      {/* Spatial Canvas */}
      <div className="relative h-[420px] sm:h-[460px] w-full overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC]">
        <MapBackdropSvg
          zone={selectedZone}
          nodes={layoutNodes}
          vaultLabel={zoneInfo.pickupDesk}
          matchConnection={matchConnection}
        />

        {/* Labeled Zone Buildings / Platforms */}
        {layoutNodes.map((node) => {
          const isMatchedTarget =
            matchConnection && matchConnection.label === node.name
          const isFocusedZone = focusedPin?.zoneName === node.name

          return (
            <div
              key={node.name}
              style={{
                left: `${node.x}%`,
                top: `${node.y}%`,
                width: `${node.w}%`,
                height: `${node.h}%`,
              }}
              className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border transition duration-300 flex flex-col justify-between p-2 ${
                isFocusedZone
                  ? 'border-[#4F46E5] bg-indigo-50/55 shadow-sm'
                  : isMatchedTarget
                    ? 'border-[#10B981] bg-emerald-50/55 shadow-sm'
                    : 'border-[#E2E8F0] bg-white/80'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono-tech text-[10px] font-bold text-[#64748B]">
                  {node.code}
                </span>
                {isMatchedTarget && (
                  <span className="rounded bg-emerald-100 px-1 py-0.5 font-mono-tech text-[9px] font-bold text-[#047857]">
                    VAULT MATCH
                  </span>
                )}
              </div>
              <span className="text-[11px] font-bold tracking-tight text-[#0F172A] leading-tight">
                {node.name}
              </span>
            </div>
          )
        })}

        {/* Central Security / Vault Custody Node (when match is in same zone) */}
        <div
          style={{ left: '37%', top: '49%' }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-2.5 py-1.5 shadow-xs flex items-center gap-1.5"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
          <span className="text-[10px] font-bold text-[#047857] whitespace-nowrap">
            {zoneInfo.pickupDesk}
          </span>
        </div>

        {/* Interactive Case Pins */}
        {plottedPins.map((pin) => {
          const isFocused = pin.item.id === focusedCaseId
          const pinColor = pin.isLost
            ? 'bg-[#F59E0B] border-amber-700 text-slate-950'
            : pin.isMatched
              ? 'bg-[#4F46E5] border-indigo-900 text-white'
              : 'bg-[#10B981] border-emerald-800 text-white'

          const pulseColor = pin.isLost
            ? 'bg-[#F59E0B]'
            : pin.isMatched
              ? 'bg-[#6366F1]'
              : 'bg-[#10B981]'

          return (
            <motion.button
              key={pin.item.id}
              type="button"
              initial={{ scale: 0.5, y: -12, opacity: 0 }}
              animate={{ scale: isFocused ? 1.18 : 1, y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 380, damping: 22 }}
              onClick={() => onSelectCase?.(isFocused ? null : pin.item.id)}
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              aria-label={`Inspect ${pin.item.title} at ${pin.zoneName} (${pin.item.status})`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer ${
                isFocused ? 'z-30' : 'z-20 hover:z-30'
              }`}
            >
              {/* Animated Indigo Sonar Ring for Focused Item Spotlight */}
              {isFocused && (
                <>
                  <motion.span
                    aria-hidden="true"
                    className="absolute -inset-4 rounded-full border-2 border-[#4F46E5]"
                    animate={{ scale: [0.65, 1.55], opacity: [0.9, 0] }}
                    transition={{ duration: 1.7, repeat: Infinity, ease: 'easeOut' }}
                  />
                  <motion.span
                    aria-hidden="true"
                    className="absolute -inset-2.5 rounded-full bg-indigo-500/20"
                    animate={{ scale: [0.9, 1.2, 0.9] }}
                    transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
                  />
                </>
              )}

              {/* Subtle Pulse Halo */}
              <span
                aria-hidden="true"
                className={`absolute -inset-1 rounded-full ${pulseColor} opacity-35 animate-ping`}
              />

              {/* Pin Marker */}
              <span
                className={`relative flex h-8 w-8 items-center justify-center rounded-full border-2 shadow-md transition group-hover:scale-110 ${pinColor}`}
              >
                {pin.isLost ? (
                  <Radar className="h-3.5 w-3.5" aria-hidden="true" />
                ) : pin.isMatched ? (
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </span>

              {/* Compact Hover Label */}
              <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#0F172A] px-2 py-0.5 text-[10px] font-semibold text-white opacity-0 shadow-md transition group-hover:opacity-100">
                {pin.item.title}
              </span>
            </motion.button>
          )
        })}

        {/* Floating Match Confidence Badge along dashed vector */}
        {matchConnection && (
          <div
            style={{
              left: `${(matchConnection.x1 + matchConnection.x2) / 2}%`,
              top: `${(matchConnection.y1 + matchConnection.y2) / 2}%`,
            }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-25 rounded-full border border-indigo-200 bg-white/95 px-2.5 py-0.5 font-mono-tech text-[10px] font-bold text-[#4F46E5] shadow-md"
          >
            {matchConnection.confidence}% Match Vector
          </div>
        )}

        {/* Sleek Floating Preview Card when any pin is clicked / spotlighted */}
        <AnimatePresence>
          {focusedPin && (
            <motion.div
              key={`preview-${focusedPin.item.id}`}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="absolute bottom-3 left-3 right-3 sm:left-auto sm:right-3 sm:w-80 z-40 rounded-2xl border border-[#E2E8F0] bg-white/95 backdrop-blur-md p-3.5 shadow-[0_12px_32px_-6px_rgba(15,23,42,0.2)]"
            >
              <div className="flex items-start gap-3">
                <ItemIllustration
                  kind={focusedPin.item.visualKind}
                  imageDataUrl={focusedPin.item.imageDataUrl}
                  className="h-16 w-16 shrink-0 rounded-xl border border-[#E2E8F0]"
                  alt={focusedPin.item.title}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-1">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        focusedPin.isLost
                          ? 'border-amber-200 bg-amber-50 text-[#B45309]'
                          : focusedPin.isMatched
                            ? 'border-indigo-200 bg-indigo-50/90 text-[#4F46E5]'
                            : 'border-emerald-200 bg-emerald-50 text-[#047857]'
                      }`}
                    >
                      {focusedPin.item.status === 'Match Found' && focusedPin.item.matchConfidence
                        ? `${focusedPin.item.matchConfidence}% Match Found`
                        : focusedPin.item.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectCase?.(null)}
                      aria-label="Close pin preview"
                      className="rounded-md p-0.5 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <h4 className="mt-1 truncate font-display text-sm font-bold text-[#0F172A]">
                    {focusedPin.item.title}
                  </h4>

                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#64748B]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#475569]">
                      <MapPin className="h-3 w-3 text-[#4F46E5]" aria-hidden="true" />
                      {focusedPin.zoneName}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {focusedPin.item.timeReported}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onInspectCase?.(focusedPin.item)}
                className="mt-3 inline-flex w-full min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#4338CA] cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verify / Inspect Case
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

interface MapBackdropSvgProps {
  zone: HubZone
  nodes: ZoneLayoutNode[]
  compact?: boolean
  vaultLabel?: string
  matchConnection?: {
    x1: number
    y1: number
    x2: number
    y2: number
  } | null
}

const MapBackdropSvg: React.FC<MapBackdropSvgProps> = ({
  zone,
  compact = false,
  matchConnection,
}) => {
  return (
    <svg
      viewBox="0 0 800 460"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {/* Subtle architectural coordinate grid */}
      <defs>
        <pattern
          id={`grid-${zone.replace(/\s+/g, '-')}-${compact ? 'm' : 'f'}`}
          width="40"
          height="40"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 40 0 L 0 0 0 40"
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="1"
            strokeOpacity="0.65"
          />
        </pattern>
      </defs>
      <rect
        width="800"
        height="460"
        fill={`url(#grid-${zone.replace(/\s+/g, '-')}-${compact ? 'm' : 'f'})`}
      />

      {/* Hub-Specific Pathways / Transit Tracks / Arena Concourse */}
      {zone === 'Campus Hub' && (
        <g stroke="#CBD5E1" strokeWidth="10" strokeLinecap="round" fill="none" opacity="0.65">
          <path d="M 160 120 L 650 120" />
          <path d="M 170 335 L 650 335" />
          <path d="M 170 120 L 170 335" />
          <path d="M 415 110 L 415 345" />
          <path d="M 650 120 L 650 335" />
          {/* Central Quad */}
          <circle cx="415" cy="228" r="46" stroke="#C7D2FE" strokeWidth="3" fill="#EEF2FF" fillOpacity="0.45" />
        </g>
      )}

      {zone === 'City Transit' && (
        <g fill="none">
          {/* Blue Line Metro Rail */}
          <path d="M 20 116 L 780 116" stroke="#C7D2FE" strokeWidth="14" />
          <path d="M 20 116 L 780 116" stroke="#6366F1" strokeWidth="3" strokeDasharray="10 8" />
          {/* Concourse Pedestrian Corridor */}
          <path d="M 175 116 L 175 338 L 655 338 L 655 116" stroke="#CBD5E1" strokeWidth="10" strokeLinecap="round" opacity="0.7" />
          <path d="M 415 116 L 415 338" stroke="#CBD5E1" strokeWidth="8" opacity="0.7" />
        </g>
      )}

      {zone === 'Public Arena' && (
        <g fill="none">
          {/* Outer Concourse Ring */}
          <ellipse cx="400" cy="230" rx="285" ry="152" stroke="#CBD5E1" strokeWidth="14" opacity="0.6" />
          {/* Inner Stadium Bowl */}
          <ellipse cx="400" cy="230" rx="145" ry="82" stroke="#C7D2FE" strokeWidth="4" fill="#EEF2FF" fillOpacity="0.35" />
          <path d="M 120 230 L 680 230" stroke="#E2E8F0" strokeWidth="6" />
        </g>
      )}

      {/* Axis Coordinates (Full View) */}
      {!compact && (
        <g fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace" opacity="0.85">
          <text x="16" y="22">SECTOR-A</text>
          <text x="380" y="22">SECTOR-C</text>
          <text x="724" y="22">SECTOR-E</text>
        </g>
      )}

      {/* Animated Dashed Connection Line for Focused Item Spotlight */}
      {matchConnection && (
        <g>
          <line
            x1={(matchConnection.x1 / 100) * 800}
            y1={(matchConnection.y1 / 100) * 460}
            x2={(matchConnection.x2 / 100) * 800}
            y2={(matchConnection.y2 / 100) * 460}
            stroke="#4F46E5"
            strokeWidth="3.5"
            strokeDasharray="8 6"
            strokeLinecap="round"
          />
          <circle
            cx={(matchConnection.x2 / 100) * 800}
            cy={(matchConnection.y2 / 100) * 460}
            r="7"
            fill="#10B981"
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
        </g>
      )}
    </svg>
  )
}

