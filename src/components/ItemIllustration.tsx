import React from 'react'
import {
  Backpack,
  CreditCard,
  Glasses,
  Headphones,
  KeyRound,
  PlugZap,
  Shirt,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { ItemVisualKind } from '../types'

interface ItemIllustrationProps {
  kind: ItemVisualKind
  imageDataUrl?: string
  variant?: 'lost' | 'found' | 'card'
  className?: string
  alt?: string
}

const VISUAL_THEME: Record<
  ItemVisualKind,
  { bg: string; accent: string; badge: string; label: string }
> = {
  headphones: {
    bg: 'from-slate-900 via-indigo-950 to-slate-800',
    accent: 'text-indigo-300',
    badge: 'WH-1000XM4',
    label: 'Sony Midnight Black',
  },
  airpods: {
    bg: 'from-slate-100 via-indigo-50 to-slate-200',
    accent: 'text-indigo-600',
    badge: 'AIRPODS PRO',
    label: 'MagSafe Case',
  },
  backpack: {
    bg: 'from-slate-800 via-slate-900 to-indigo-950',
    accent: 'text-slate-200',
    badge: 'COMMUTER 20L',
    label: 'Matte Nylon',
  },
  keys: {
    bg: 'from-amber-50 via-indigo-50 to-slate-100',
    accent: 'text-amber-600',
    badge: '3 KEYS + FOB',
    label: 'Paracord Keyring',
  },
  bottle: {
    bg: 'from-sky-50 via-blue-100 to-indigo-100',
    accent: 'text-blue-700',
    badge: '32 OZ FLASK',
    label: 'Cobalt Insulated',
  },
  wallet: {
    bg: 'from-amber-100 via-orange-50 to-stone-100',
    accent: 'text-amber-800',
    badge: 'BIFOLD',
    label: 'Saddle Leather',
  },
  idcard: {
    bg: 'from-indigo-50 via-white to-emerald-50',
    accent: 'text-indigo-700',
    badge: 'SMART ID',
    label: 'Campus Credential',
  },
  jacket: {
    bg: 'from-indigo-900 via-blue-900 to-slate-800',
    accent: 'text-sky-200',
    badge: 'DENIM M',
    label: 'Corduroy Collar',
  },
  'laptop-charger': {
    bg: 'from-slate-100 via-teal-50 to-indigo-50',
    accent: 'text-teal-700',
    badge: 'USB-C 96W',
    label: 'Braided Cable',
  },
  glasses: {
    bg: 'from-stone-100 via-amber-50 to-slate-100',
    accent: 'text-stone-700',
    badge: 'OPTICAL',
    label: 'Tortoiseshell',
  },
}

export const ItemIllustration: React.FC<ItemIllustrationProps> = ({
  kind,
  imageDataUrl,
  variant = 'card',
  className = '',
  alt = 'Item visual preview',
}) => {
  if (imageDataUrl) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={imageDataUrl}
          alt={alt}
          className="h-full w-full object-cover"
        />
      </div>
    )
  }

  const theme = VISUAL_THEME[kind]
  const isDark = kind === 'headphones' || kind === 'backpack' || kind === 'jacket'

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${theme.bg} flex flex-col items-center justify-center p-4 select-none ${className}`}
      aria-label={alt}
    >
      {/* Subtle scanner grid overlay */}
      <div className="pointer-events-none absolute inset-0 bg-scanner-grid opacity-55" />

      {/* Corner reticle marks for AI detective aesthetic */}
      <div className="pointer-events-none absolute inset-2.5">
        <span className={`absolute top-0 left-0 h-2.5 w-2.5 border-t-2 border-l-2 rounded-tl-xs ${isDark ? 'border-indigo-400/60' : 'border-indigo-500/40'}`} />
        <span className={`absolute top-0 right-0 h-2.5 w-2.5 border-t-2 border-r-2 rounded-tr-xs ${isDark ? 'border-indigo-400/60' : 'border-indigo-500/40'}`} />
        <span className={`absolute bottom-0 left-0 h-2.5 w-2.5 border-b-2 border-l-2 rounded-bl-xs ${isDark ? 'border-indigo-400/60' : 'border-indigo-500/40'}`} />
        <span className={`absolute bottom-0 right-0 h-2.5 w-2.5 border-b-2 border-r-2 rounded-br-xs ${isDark ? 'border-indigo-400/60' : 'border-indigo-500/40'}`} />
      </div>

      {/* Custom SVG / Icon render */}
      <div className="relative z-10 flex items-center justify-center">
        {kind === 'headphones' && (
          <div className="relative flex items-center justify-center">
            <div className="h-16 w-16 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 flex items-center justify-center shadow-lg">
              <Headphones className="h-9 w-9 text-indigo-300" strokeWidth={1.75} />
            </div>
            {variant === 'found' && (
              <span
                title="Private Detail: Yellow duck charm & left ear mark"
                className="absolute -bottom-1.5 -right-2 flex items-center gap-0.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-900 shadow-sm"
              >
                <Sparkles className="h-2.5 w-2.5" /> Vault
              </span>
            )}
          </div>
        )}

        {kind === 'airpods' && (
          <svg viewBox="0 0 64 64" className="h-16 w-16 drop-shadow-sm" aria-hidden="true">
            <rect x="14" y="12" width="36" height="40" rx="12" fill="#FFFFFF" stroke="#6366F1" strokeWidth="2.5" />
            <line x1="14" y1="27" x2="50" y2="27" stroke="#CBD5E1" strokeWidth="2" />
            <rect x="25" y="24" width="14" height="3" rx="1.5" fill="#94A3B8" />
            <circle cx="32" cy="37" r="2.5" fill="#10B981" />
          </svg>
        )}

        {kind === 'bottle' && (
          <svg viewBox="0 0 64 64" className="h-16 w-16 drop-shadow-sm" aria-hidden="true">
            <rect x="25" y="7" width="14" height="7" rx="2" fill="#1E293B" />
            <rect x="22" y="14" width="20" height="42" rx="6" fill="#2563EB" stroke="#1E40AF" strokeWidth="2" />
            <rect x="22" y="29" width="20" height="10" fill="#1D4ED8" opacity="0.6" />
            <circle cx="32" cy="34" r="3" fill="#FFFFFF" opacity="0.85" />
          </svg>
        )}

        {kind === 'backpack' && (
          <div className="h-16 w-16 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 flex items-center justify-center shadow-lg">
            <Backpack className="h-9 w-9 text-indigo-200" strokeWidth={1.75} />
          </div>
        )}

        {kind === 'keys' && (
          <div className="h-16 w-16 rounded-2xl bg-white/85 border border-amber-200 flex items-center justify-center shadow-sm">
            <KeyRound className="h-9 w-9 text-amber-600" strokeWidth={1.75} />
          </div>
        )}

        {kind === 'wallet' && (
          <div className="h-16 w-16 rounded-2xl bg-white/85 border border-amber-200 flex items-center justify-center shadow-sm">
            <Wallet className="h-9 w-9 text-amber-800" strokeWidth={1.75} />
          </div>
        )}

        {kind === 'idcard' && (
          <div className="h-16 w-16 rounded-2xl bg-white/90 border border-indigo-200 flex items-center justify-center shadow-sm">
            <CreditCard className="h-9 w-9 text-indigo-600" strokeWidth={1.75} />
          </div>
        )}

        {kind === 'jacket' && (
          <div className="h-16 w-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shadow-lg">
            <Shirt className="h-9 w-9 text-sky-200" strokeWidth={1.75} />
          </div>
        )}

        {kind === 'laptop-charger' && (
          <div className="h-16 w-16 rounded-2xl bg-white/90 border border-teal-200 flex items-center justify-center shadow-sm">
            <PlugZap className="h-9 w-9 text-teal-600" strokeWidth={1.75} />
          </div>
        )}

        {kind === 'glasses' && (
          <div className="h-16 w-16 rounded-2xl bg-white/90 border border-stone-200 flex items-center justify-center shadow-sm">
            <Glasses className="h-9 w-9 text-stone-700" strokeWidth={1.75} />
          </div>
        )}
      </div>

      {/* Subtle hardware tag */}
      <span
        className={`relative z-10 mt-2.5 rounded-full px-2 py-0.5 text-[10px] font-mono-tech font-medium tracking-wider uppercase ${
          isDark
            ? 'bg-white/10 text-indigo-100 border border-white/15'
            : 'bg-white/85 text-slate-700 border border-slate-200/80 shadow-2xs'
        }`}
      >
        {theme.badge}
      </span>
    </div>
  )
}

/** Deterministic crisp SVG QR code matrix for recovery passes */
export const RecoveryQrCode: React.FC<{ code: string; size?: number }> = ({
  code,
  size = 112,
}) => {
  const gridSize = 15
  // Seed hash from recovery code string
  let seed = 0
  for (let i = 0; i < code.length; i++) {
    seed = (seed * 31 + code.charCodeAt(i)) >>> 0
  }

  const isFinderCell = (r: number, c: number) => {
    const inTopLeft = r < 5 && c < 5
    const inTopRight = r < 5 && c >= gridSize - 5
    const inBottomLeft = r >= gridSize - 5 && c < 5
    return inTopLeft || inTopRight || inBottomLeft
  }

  const finderFilled = (r: number, c: number) => {
    const localR = r >= gridSize - 5 ? r - (gridSize - 5) : r
    const localC = c >= gridSize - 5 ? c - (gridSize - 5) : c
    if (localR === 0 || localR === 4 || localC === 0 || localC === 4) return true
    if (localR === 2 && localC === 2) return true
    return false
  }

  const cells: { r: number; c: number }[] = []
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (isFinderCell(r, c)) {
        if (finderFilled(r, c)) cells.push({ r, c })
      } else {
        const bit = ((seed ^ (r * 37 + c * 17 + r * c)) >>> ((r + c) % 5)) & 1
        if (bit === 1 || (r === 6 && c % 2 === 0)) {
          cells.push({ r, c })
        }
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${gridSize} ${gridSize}`}
      role="img"
      aria-label={`Secure Recovery Pass QR code for ${code}`}
      className="rounded-lg bg-white p-1.5 border border-slate-200 shadow-2xs"
    >
      {cells.map(({ r, c }) => (
        <rect
          key={`${r}-${c}`}
          x={c + 0.08}
          y={r + 0.08}
          width={0.84}
          height={0.84}
          rx={0.18}
          fill="#0F172A"
        />
      ))}
    </svg>
  )
}

