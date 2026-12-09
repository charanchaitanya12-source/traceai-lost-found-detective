import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { TraceUser } from '../types'

export const TRACEAI_AUTH_USER_KEY = 'traceai_authenticated_user'
export const TRACEAI_REGISTERED_USERS_KEY = 'traceai_registered_users'

type AuthTab = 'signup' | 'signin'

interface StoredAccount {
  email: string
  phone: string
  password: string
  createdAt: string
}

interface AuthGateProps {
  onAuthenticated: (user: TraceUser) => void
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '')
}

function deriveNameFromEmail(email: string): string {
  const local = email.split('@')[0] || 'Member'
  return local
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'TA'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function buildAuthenticatedUser(email: string, phone: string): TraceUser {
  const cleanEmail = email.trim().toLowerCase()
  const name = deriveNameFromEmail(cleanEmail)
  return {
    id: `USR-${Math.floor(1000 + Math.random() * 8999)}`,
    name,
    email: cleanEmail,
    phone: phone.trim(),
    identifier: cleanEmail,
    role: 'User / Commuter',
    verifiedBadge: 'Verified Member',
    initials: getInitials(name),
  }
}

function loadRegisteredAccounts(): StoredAccount[] {
  try {
    const raw = window.localStorage.getItem(TRACEAI_REGISTERED_USERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as StoredAccount[]) : []
  } catch {
    return []
  }
}

function saveRegisteredAccounts(accounts: StoredAccount[]) {
  try {
    window.localStorage.setItem(TRACEAI_REGISTERED_USERS_KEY, JSON.stringify(accounts))
  } catch {
    // Ignore storage errors
  }
}

export const AuthGate: React.FC<AuthGateProps> = ({ onAuthenticated }) => {
  const [activeTab, setActiveTab] = useState<AuthTab>('signup')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const unlockWithUser = (user: TraceUser) => {
    try {
      window.localStorage.setItem(TRACEAI_AUTH_USER_KEY, JSON.stringify(user))
    } catch {
      // Ignore storage errors
    }
    onAuthenticated(user)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const cleanEmail = email.trim().toLowerCase()
    const cleanPhone = phone.trim()
    const phoneDigits = normalizePhone(cleanPhone)

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address (e.g. name@example.com).')
      return
    }

    if (phoneDigits.length < 7) {
      setError('Please enter a valid phone number (at least 7 digits, e.g. +91 98765 43210).')
      return
    }

    if (password.length < 4) {
      setError('Please enter a password of at least 4 characters.')
      return
    }

    const accounts = loadRegisteredAccounts()

    if (activeTab === 'signup') {
      const filtered = accounts.filter((acc) => acc.email.toLowerCase() !== cleanEmail)
      const nextAccounts: StoredAccount[] = [
        ...filtered,
        {
          email: cleanEmail,
          phone: cleanPhone,
          password,
          createdAt: new Date().toISOString(),
        },
      ]
      saveRegisteredAccounts(nextAccounts)
      setError(null)
      unlockWithUser(buildAuthenticatedUser(cleanEmail, cleanPhone))
      return
    }

    // Sign In verification against saved accounts
    const existing = accounts.find((acc) => acc.email.toLowerCase() === cleanEmail)
    if (existing) {
      if (existing.password !== password) {
        setError('Incorrect password for this email address. Please try again.')
        return
      }
      if (normalizePhone(existing.phone) !== phoneDigits) {
        setError('Phone number does not match the registered account for this email.')
        return
      }
      setError(null)
      unlockWithUser(buildAuthenticatedUser(existing.email, existing.phone))
      return
    }

    if (accounts.length > 0) {
      setError('No account found for that email address. Please switch to Create Account.')
      return
    }

    // First-time Sign In with valid credentials registers & unlocks cleanly
    saveRegisteredAccounts([
      {
        email: cleanEmail,
        phone: cleanPhone,
        password,
        createdAt: new Date().toISOString(),
      },
    ])
    setError(null)
    unlockWithUser(buildAuthenticatedUser(cleanEmail, cleanPhone))
  }

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-alabaster-canvas px-4 py-10 overflow-hidden">
      {/* Soft Aurora Indigo, Violet, and Sky Radial Mesh Gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full bg-indigo-400/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 -right-24 h-[420px] w-[420px] rounded-full bg-sky-400/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/3 h-[380px] w-[380px] rounded-full bg-violet-400/15 blur-3xl"
      />

      <motion.main
        id="main-content"
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 w-full max-w-md rounded-3xl border border-indigo-100 bg-white/95 backdrop-blur-xl p-8 shadow-[0_24px_60px_rgba(79,70,229,0.12)]"
      >
        {/* TraceAI Logo Badge */}
        <div className="flex flex-col items-center text-center">
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
            <Search className="h-6 w-6 relative z-10" aria-hidden="true" />
            <motion.span
              aria-hidden="true"
              className="absolute inset-0 rounded-2xl border-2 border-sky-300/80"
              animate={{ scale: [1, 1.24, 1.35], opacity: [0.65, 0.25, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
            />
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[#10B981] ring-2 ring-white"
            />
          </div>

          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#0F172A]">
            Trace<span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">AI</span>
          </h1>
          <p className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-indigo-50/80 px-3 py-0.5 text-[11px] font-semibold text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            The Autonomous Lost &amp; Found Detective
          </p>
        </div>

        {/* Tab Toggle: Create Account (default) vs Sign In */}
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="mt-6 grid grid-cols-2 rounded-2xl border border-indigo-100 bg-[#F8FAFF] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'signup'}
            onClick={() => {
              setActiveTab('signup')
              setError(null)
            }}
            className={`relative rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${
              activeTab === 'signup'
                ? 'text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {activeTab === 'signup' && (
              <motion.span
                layoutId="authGateTabPill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 shadow-sm"
              />
            )}
            <span className="relative z-10">Create Account</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'signin'}
            onClick={() => {
              setActiveTab('signin')
              setError(null)
            }}
            className={`relative rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${
              activeTab === 'signin'
                ? 'text-white'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {activeTab === 'signin' && (
              <motion.span
                layoutId="authGateTabPill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 shadow-sm"
              />
            )}
            <span className="relative z-10">Sign In</span>
          </button>
        </div>

        {/* Required 3-Field Form */}
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs font-semibold text-orange-800"
            >
              {error}
            </div>
          )}

          {/* 1. Email Address */}
          <div>
            <label htmlFor="gate-email" className="block text-xs font-semibold text-[#0F172A]">
              Email Address <span aria-hidden="true" className="text-indigo-600">*</span>
            </label>
            <div className="relative mt-1">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="gate-email"
                name="email"
                type="email"
                required
                autoComplete="username"
                spellCheck={false}
                enterKeyHint="next"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError(null)
                }}
                placeholder="name@example.com"
                className="w-full min-h-[46px] rounded-xl border border-indigo-100 bg-white pl-10 pr-3.5 text-sm text-[#0F172A] transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* 2. Phone Number */}
          <div>
            <label htmlFor="gate-phone" className="block text-xs font-semibold text-[#0F172A]">
              Phone Number <span aria-hidden="true" className="text-indigo-600">*</span>
            </label>
            <div className="relative mt-1">
              <Phone
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="gate-phone"
                name="phone"
                type="tel"
                required
                autoComplete="tel"
                inputMode="tel"
                enterKeyHint="next"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value)
                  if (error) setError(null)
                }}
                placeholder="+91 98765 43210"
                className="w-full min-h-[46px] rounded-xl border border-indigo-100 bg-white pl-10 pr-3.5 text-sm text-[#0F172A] transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* 3. Password with Show/Hide Eye Toggle */}
          <div>
            <label htmlFor="gate-password" className="block text-xs font-semibold text-[#0F172A]">
              Password <span aria-hidden="true" className="text-indigo-600">*</span>
            </label>
            <div className="relative mt-1 flex items-center">
              <Lock
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                id="gate-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete={activeTab === 'signup' ? 'new-password' : 'current-password'}
                enterKeyHint="done"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (error) setError(null)
                }}
                placeholder="••••••••"
                className="w-full min-h-[46px] rounded-xl border border-indigo-100 bg-white pl-10 pr-11 text-sm text-[#0F172A] transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 rounded-lg p-1.5 text-[#64748B] hover:bg-indigo-50 hover:text-[#0F172A] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="mt-2 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] cursor-pointer"
          >
            <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
            {activeTab === 'signup' ? 'Create Account & Enter TraceAI' : 'Sign In & Enter TraceAI'}
          </button>
        </form>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#64748B]">
          <Sparkles className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
          Your verified email &amp; phone auto-fill Lost &amp; Found reports.
        </p>
      </motion.main>
    </div>
  )
}

