import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  MapPin,
  Pause,
  Play,
  Radar,
  RotateCcw,
  ScanLine,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react'
import { LostFoundCase, TraceUser } from '../types'
import { ItemIllustration, RecoveryQrCode } from './ItemIllustration'

export type ModalMode = 'interactive' | 'demo'

interface AgenticWorkflowModalProps {
  isOpen: boolean
  mode: ModalMode
  activeCase: LostFoundCase | null
  currentUser?: TraceUser | null
  onClose: () => void
  onVerifiedCase: (caseId: string) => void
  onMarkRecovered: (caseId: string) => void
}

interface ChatMessage {
  id: string
  sender: 'agent' | 'user' | 'system-error'
  text: string
  verified?: boolean
}

const DEMO_STAGE_LABELS = [
  '1. Lost Report',
  '2. Laser Scan',
  '3. Radar Search',
  '4. 94% Match',
  '5. AI Gate Chat',
  '6. Recovery Pass',
]

export const AgenticWorkflowModal: React.FC<AgenticWorkflowModalProps> = ({
  isOpen,
  mode,
  activeCase,
  currentUser = null,
  onClose,
  onVerifiedCase,
  onMarkRecovered,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // Interactive mode state
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [scanProgress, setScanProgress] = useState(0)
  const [scanComplete, setScanComplete] = useState(false)

  // Chat state (for Step 2)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [currentQIndex, setCurrentQIndex] = useState(0)
  const [userInput, setUserInput] = useState('')
  const [agentTyping, setAgentTyping] = useState(false)
  const [verificationPassed, setVerificationPassed] = useState(false)
  const [markedRecoveredLocal, setMarkedRecoveredLocal] = useState(false)

  // Demo mode state (6 stages: 0..5)
  const [demoStage, setDemoStage] = useState(0)
  const [demoPaused, setDemoPaused] = useState(false)
  const [demoItemsScanned, setDemoItemsScanned] = useState(0)
  const [demoChatStep, setDemoChatStep] = useState(0) // 0..6 inside stage 4
  const [demoTypedPreview, setDemoTypedPreview] = useState('')

  // Open/close native <dialog> via showModal() + closedby fallback
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && !dialog.open) {
      dialog.showModal()
    } else if (!isOpen && dialog.open) {
      dialog.close()
    }
  }, [isOpen])

  // Fallback for browsers without native closedby="any" + returnValue reset
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      dialog.returnValue = ''
      onClose()
    }
    dialog.addEventListener('close', handleClose)

    let cleanupFallback: (() => void) | undefined
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect()
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
      }
      let pressedOutside = false
      const onDown = (e: PointerEvent) => {
        pressedOutside = outside(e)
      }
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && outside(e)) dialog.close()
      }
      dialog.addEventListener('pointerdown', onDown)
      dialog.addEventListener('pointerup', onUp)
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown)
        dialog.removeEventListener('pointerup', onUp)
      }
    }

    return () => {
      dialog.removeEventListener('close', handleClose)
      cleanupFallback?.()
    }
  }, [onClose])

  // Reset state whenever case or mode changes and modal opens
  useEffect(() => {
    if (!isOpen || !activeCase) return

    setMarkedRecoveredLocal(activeCase.status === 'Recovered')

    if (mode === 'demo') {
      setDemoStage(0)
      setDemoPaused(false)
      setDemoItemsScanned(0)
      setDemoChatStep(0)
      setDemoTypedPreview('')
      return
    }

    // Interactive mode initialization
    if (activeCase.status === 'Verified Claim' || activeCase.status === 'Recovered') {
      setStep(3)
      setScanProgress(100)
      setScanComplete(true)
      setVerificationPassed(true)
    } else {
      setStep(1)
      setScanProgress(0)
      setScanComplete(false)
      setVerificationPassed(false)
    }

    const questions = activeCase.verificationQuestions ?? []
    setCurrentQIndex(0)
    setUserInput('')
    setAgentTyping(false)
    setMessages(
      questions.length > 0
        ? [
          {
            id: 'intro',
            sender: 'agent',
            text: `Hi! I'm the TraceAI Detective Agent. To protect "${activeCase.title}" from false claims, please answer ${questions.length} quick security questions from the finder's private vault notes.`,
          },
          {
            id: 'q-0',
            sender: 'agent',
            text: `Question 1: ${questions[0].question}`,
          },
        ]
        : []
    )
  }, [isOpen, mode, activeCase])

  // Interactive Step 1 active scan progress bar
  useEffect(() => {
    if (!isOpen || mode !== 'interactive' || step !== 1 || scanComplete) return

    const interval = window.setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(interval)
          setScanComplete(true)
          return 100
        }
        return prev + 8
      })
    }, 95)

    return () => window.clearInterval(interval)
  }, [isOpen, mode, step, scanComplete])

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, agentTyping, demoChatStep])

  // Demo Mode Orchestration (30-second end-to-end simulation)
  useEffect(() => {
    if (!isOpen || mode !== 'demo' || demoPaused) return

    let timer: number | undefined

    if (demoStage === 0) {
      // Filing Lost Report (3.2s)
      timer = window.setTimeout(() => setDemoStage(1), 3200)
    } else if (demoStage === 1) {
      // Laser Scan Tag Extraction (3.2s)
      timer = window.setTimeout(() => {
        setDemoItemsScanned(12)
        setDemoStage(2)
      }, 3200)
    } else if (demoStage === 2) {
      // Radar scan counting up to 148 items (3.0s)
      const countInterval = window.setInterval(() => {
        setDemoItemsScanned((prev) => {
          if (prev >= 148) {
            window.clearInterval(countInterval)
            return 148
          }
          return Math.min(148, prev + 14)
        })
      }, 170)
      timer = window.setTimeout(() => {
        setDemoItemsScanned(148)
        setDemoStage(3)
      }, 3000)
      return () => {
        window.clearInterval(countInterval)
        if (timer) window.clearTimeout(timer)
      }
    } else if (demoStage === 3) {
      // Potential Match Discovered (94% Match) (3.6s)
      timer = window.setTimeout(() => {
        setDemoChatStep(0)
        setDemoTypedPreview('')
        setDemoStage(4)
      }, 3600)
    } else if (demoStage === 4) {
      // Agent Verification Chat choreography (~10.5s total)
      const stepDelays: Record<number, number> = {
        0: 1100, // Q1 appears
        1: 1400, // Auto-typing answer 1
        2: 1200, // User sends answer 1 -> Detective verifies
        3: 1300, // Q2 appears
        4: 1400, // Auto-typing answer 2
        5: 1300, // User sends answer 2 -> Verified 100%
        6: 1800, // Transition to Pass
      }
      const delay = stepDelays[demoChatStep] ?? 1400

      if (demoChatStep === 1) {
        setDemoTypedPreview('A small yellow duck keychain')
      } else if (demoChatStep === 4) {
        setDemoTypedPreview('On the left ear cup')
      } else {
        setDemoTypedPreview('')
      }

      timer = window.setTimeout(() => {
        if (demoChatStep < 6) {
          setDemoChatStep((s) => s + 1)
        } else {
          setDemoStage(5)
        }
      }, delay)
    }

    return () => {
      if (timer) window.clearTimeout(timer)
    }
  }, [isOpen, mode, demoStage, demoPaused, demoChatStep])

  if (!activeCase) return null

  const questions = activeCase.verificationQuestions ?? []
  const breakdown = activeCase.matchBreakdown ?? {
    overall: activeCase.matchConfidence ?? 94,
    visualSimilarity: 96,
    descriptionMatch: 91,
    timeLocationOverlap: 95,
    matchedVaultId: 'VAULT-4419',
    matchedLocation: activeCase.location,
    matchedTime: 'Today, 11:42 AM',
    finderNoteSummary: 'Secured in campus vault.',
  }
  const recoveryCode = activeCase.recoveryCode ?? 'TRC-9842'
  const pickupPoint = activeCase.pickupPoint ?? 'Campus Security Office / Main Desk'

  const handleSendAnswer = (overrideText?: string) => {
    const answerText = (overrideText ?? userInput).trim()
    if (!answerText || agentTyping || verificationPassed) return

    const currentQ = questions[currentQIndex]
    if (!currentQ) return

    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, sender: 'user', text: answerText },
    ])
    setUserInput('')
    setAgentTyping(true)

    const normalized = answerText.toLowerCase()
    const isCorrect = currentQ.expectedKeywords.some((kw) =>
      normalized.includes(kw.toLowerCase())
    )

    window.setTimeout(() => {
      setAgentTyping(false)
      if (!isCorrect) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sender: 'system-error',
            text: `Security Gate Mismatch: "${answerText}" does not match the finder's private vault record. Please re-check your item details or try again.`,
          },
        ])
        return
      }

      const verifiedMsg: ChatMessage = {
        id: `verified-${Date.now()}`,
        sender: 'agent',
        text: currentQ.verifiedReply,
        verified: true,
      }

      if (currentQIndex + 1 < questions.length) {
        const nextIdx = currentQIndex + 1
        setCurrentQIndex(nextIdx)
        setMessages((prev) => [
          ...prev,
          verifiedMsg,
          {
            id: `q-${nextIdx}-${Date.now()}`,
            sender: 'agent',
            text: `Question ${nextIdx + 1}: ${questions[nextIdx].question}`,
          },
        ])
      } else {
        setVerificationPassed(true)
        onVerifiedCase(activeCase.id)
        setMessages((prev) => [...prev, verifiedMsg])
      }
    }, 650)
  }

  const handleChatKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault()
      handleSendAnswer()
    }
  }

  const handleConfirmRecovered = () => {
    setMarkedRecoveredLocal(true)
    onMarkRecovered(activeCase.id)
  }

  const jumpToDemoStage = (idx: number) => {
    setDemoStage(idx)
    if (idx === 2) setDemoItemsScanned(64)
    if (idx === 4) {
      setDemoChatStep(0)
      setDemoTypedPreview('')
    }
  }

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby="agentic-modal-title"
      className="w-full max-w-4xl rounded-3xl bg-transparent p-0 text-left shadow-2xl"
    >
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Modal Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/90 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1
                  id="agentic-modal-title"
                  className="font-display text-base sm:text-lg font-extrabold text-slate-900"
                >
                  {mode === 'demo'
                    ? 'Interactive Walkthrough: Watch AI Solve a Case'
                    : 'AI Detective Match & Verification Gate'}
                </h1>
                {mode === 'demo' && (
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                    DEMO MODE
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Case <span className="font-mono-tech font-semibold text-slate-700">{activeCase.id}</span> •{' '}
                {activeCase.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {mode === 'demo' && (
              <>
                <button
                  type="button"
                  onClick={() => setDemoPaused((p) => !p)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {demoPaused ? (
                    <>
                      <Play className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                      Resume
                    </>
                  ) : (
                    <>
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      Pause
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoPaused(false)
                    setDemoStage(0)
                    setDemoChatStep(0)
                    setDemoItemsScanned(0)
                    setMarkedRecoveredLocal(false)
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Replay
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close modal"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Stepper / Timeline Header */}
        {mode === 'demo' ? (
          <div className="border-b border-slate-100 bg-white px-5 py-3 sm:px-6">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {DEMO_STAGE_LABELS.map((label, idx) => {
                const isDone = idx < demoStage
                const isCurrent = idx === demoStage
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => jumpToDemoStage(idx)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${isCurrent
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : isDone
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="border-b border-slate-100 bg-white px-5 py-3 sm:px-6">
            <ol className="grid grid-cols-3 gap-2 text-xs font-semibold">
              <li
                className={`flex items-center gap-2 rounded-xl px-3 py-2 border ${step === 1
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-800'
                  : 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                  }`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-bold shadow-2xs">
                  {step > 1 ? '✓' : '1'}
                </span>
                <span className="truncate">AI Match Engine</span>
              </li>
              <li
                className={`flex items-center gap-2 rounded-xl px-3 py-2 border ${step === 2
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-800'
                  : step > 2
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-bold shadow-2xs">
                  {step > 2 ? '✓' : '2'}
                </span>
                <span className="truncate">Ownership Gate</span>
              </li>
              <li
                className={`flex items-center gap-2 rounded-xl px-3 py-2 border ${step === 3
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] font-bold shadow-2xs">
                  3
                </span>
                <span className="truncate">Recovery Pass</span>
              </li>
            </ol>
          </div>
        )}

        {/* Modal Body */}
        <div className="max-h-[72dvh] overflow-y-auto p-5 sm:p-6 bg-[#F8FAFC]">
          {/* ==================== DEMO MODE VIEW ==================== */}
          {mode === 'demo' && (
            <AnimatePresence mode="wait">
              {demoStage === 0 && (
                <motion.div
                  key="demo-0"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
                >
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Step 1 of 6 • User Files Lost Report
                  </div>
                  <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
                    Filing Lost Report: Sony WH-1000XM4 Headphones
                  </h2>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12 items-center">
                    <div className="sm:col-span-5">
                      <ItemIllustration
                        kind="headphones"
                        className="h-44 w-full rounded-2xl border border-slate-200"
                      />
                    </div>
                    <div className="sm:col-span-7 space-y-3 text-sm">
                      <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/80">
                        <span className="text-[11px] font-semibold uppercase text-slate-400">Item Title</span>
                        <p className="font-semibold text-slate-900">Sony WH-1000XM4 Headphones</p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/80">
                          <span className="text-[11px] font-semibold uppercase text-slate-400">Zone</span>
                          <p className="font-semibold text-slate-900">Library • Floor 2</p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/80">
                          <span className="text-[11px] font-semibold uppercase text-slate-400">Time Lost</span>
                          <p className="font-semibold text-slate-900">Today, 11:30 AM</p>
                        </div>
                      </div>
                      <div className="rounded-xl bg-amber-50/70 p-3 border border-amber-200 text-xs text-amber-900 font-medium">
                        “Left on quiet study booth desk. Has a faint scratch on left ear cup.”
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {demoStage === 1 && (
                <motion.div
                  key="demo-1"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="rounded-2xl border border-indigo-200 bg-white p-5 sm:p-6 shadow-sm"
                >
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
                    <ScanLine className="h-4 w-4 animate-pulse" aria-hidden="true" />
                    Step 2 of 6 • AI Vision Laser Tag Extraction
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-12 items-center">
                    <div className="sm:col-span-5 relative overflow-hidden rounded-2xl border border-indigo-300">
                      <ItemIllustration kind="headphones" className="h-52 w-full" />
                      <div className="animate-laser-sweep absolute inset-x-0 top-0 h-1 bg-cyan-300 shadow-[0_0_20px_5px_rgba(34,211,238,0.85)]" />
                    </div>
                    <div className="sm:col-span-7 space-y-2.5">
                      <p className="text-sm font-semibold text-slate-800">
                        Extracting multi-modal visual &amp; semantic tags:
                      </p>
                      {[
                        ['Category', 'Audio Gear'],
                        ['Brand', 'Sony'],
                        ['Color', 'Midnight Black'],
                        ['Distinguishing Marks', 'Scratch on left ear cup'],
                      ].map(([k, v], i) => (
                        <motion.div
                          key={k}
                          initial={{ opacity: 0, x: 14 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.25 }}
                          className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/60 px-3.5 py-2.5 text-xs"
                        >
                          <span className="font-medium text-slate-600">{k}</span>
                          <span className="font-mono-tech font-bold text-indigo-700">{v}</span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {demoStage === 2 && (
                <motion.div
                  key="demo-2"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="rounded-2xl border border-indigo-200 bg-white p-8 text-center shadow-sm"
                >
                  <div className="mx-auto relative flex h-36 w-36 items-center justify-center">
                    <div className="absolute inset-0 rounded-full border-2 border-indigo-200" />
                    <div className="absolute inset-4 rounded-full border border-indigo-300" />
                    <motion.div
                      className="absolute inset-0 rounded-full border-2 border-indigo-500"
                      animate={{ scale: [0.6, 1.25], opacity: [0.8, 0] }}
                      transition={{ duration: 1.4, repeat: Infinity }}
                    />
                    <div className="animate-radar-sweep absolute inset-1 rounded-full bg-gradient-to-tr from-indigo-500/25 via-transparent to-transparent" />
                    <Radar className="h-10 w-10 text-indigo-600 relative z-10" aria-hidden="true" />
                  </div>
                  <h2 className="mt-5 font-display text-xl font-bold text-slate-900">
                    Scanning {demoItemsScanned} items across Campus Hub Vaults...
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Cross-referencing visual embeddings, Library proximity logs, and time overlap.
                  </p>
                </motion.div>
              )}

              {demoStage === 3 && (
                <motion.div
                  key="demo-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="rounded-2xl border border-indigo-200 bg-white p-5 sm:p-6 shadow-sm space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold text-white">
                      <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                      Potential Match Discovered (94% Match)
                    </span>
                    <span className="font-mono-tech text-xs text-slate-500">VAULT-4419 • Library Main Desk</span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-3">
                      <span className="text-[11px] font-bold uppercase text-amber-700">Lost Report Photo</span>
                      <ItemIllustration kind="headphones" variant="lost" className="mt-2 h-36 rounded-xl" />
                      <p className="mt-2 text-xs font-semibold text-slate-800">Sony WH-1000XM4 (User Report)</p>
                    </div>
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3">
                      <span className="text-[11px] font-bold uppercase text-emerald-700">Found Vault Photo</span>
                      <ItemIllustration kind="headphones" variant="found" className="mt-2 h-36 rounded-xl" />
                      <p className="mt-2 text-xs font-semibold text-slate-800">Vault #4419 (Library Monitor)</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      ['Visual Similarity', 96],
                      ['Description Match', 91],
                      ['Time-Location Overlap', 95],
                    ].map(([label, score]) => (
                      <div key={String(label)} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <div className="flex justify-between text-xs font-semibold text-slate-700">
                          <span>{label}</span>
                          <span className="font-mono-tech text-indigo-700">{score}%</span>
                        </div>
                        <div className="mt-2 h-2 rounded-full bg-slate-200 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${score}%` }}
                            transition={{ duration: 0.7 }}
                            className="h-full rounded-full bg-indigo-600"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {demoStage === 4 && (
                <motion.div
                  key="demo-4"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-indigo-600" aria-hidden="true" />
                      <span className="font-display text-sm font-bold text-slate-900">
                        Step 5 of 6 • Detective Agent Ownership Verification Chat
                      </span>
                    </div>
                    <span className="font-mono-tech text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                      ANTI-SCAMMER GATE
                    </span>
                  </div>

                  <div className="space-y-3 text-sm">
                    <div className="flex gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                        <Bot className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="rounded-2xl rounded-tl-xs bg-slate-100 px-4 py-2.5 text-slate-800 max-w-lg">
                        <p className="text-[11px] font-bold text-indigo-700 mb-0.5">Detective Agent • Security Q1</p>
                        What sticker or keychain accessory, if any, is attached to this item?
                      </div>
                    </div>

                    {demoChatStep >= 2 && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex justify-end gap-2.5"
                      >
                        <div className="rounded-2xl rounded-tr-xs bg-indigo-600 px-4 py-2.5 text-white max-w-md">
                          A small yellow duck keychain
                        </div>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                          <User className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </motion.div>
                    )}

                    {demoChatStep >= 2 && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex gap-2.5"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="rounded-2xl rounded-tl-xs border border-emerald-200 bg-emerald-50 px-4 py-2 text-emerald-900 font-semibold">
                          Verified! Detail matches found item records.
                        </div>
                      </motion.div>
                    )}

                    {demoChatStep >= 3 && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex gap-2.5"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white">
                          <Bot className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="rounded-2xl rounded-tl-xs bg-slate-100 px-4 py-2.5 text-slate-800 max-w-lg">
                          <p className="text-[11px] font-bold text-indigo-700 mb-0.5">Detective Agent • Security Q2</p>
                          Where specifically on the item is the scratch or mark located?
                        </div>
                      </motion.div>
                    )}

                    {demoChatStep >= 5 && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex justify-end gap-2.5"
                      >
                        <div className="rounded-2xl rounded-tr-xs bg-indigo-600 px-4 py-2.5 text-white max-w-md">
                          On the left ear cup
                        </div>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                          <User className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </motion.div>
                    )}

                    {demoChatStep >= 5 && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex gap-2.5"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="rounded-2xl rounded-tl-xs border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-emerald-900 font-bold">
                          Ownership Verified (100% match)! Issuing Secure Recovery Pass...
                        </div>
                      </motion.div>
                    )}
                  </div>

                  {/* Simulated typing bar */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 flex items-center justify-between">
                    <span className="font-mono-tech">
                      {demoTypedPreview
                        ? `Typing response: "${demoTypedPreview}"`
                        : demoChatStep < 5
                          ? 'Detective Agent verifying cryptographic vault hash...'
                          : 'VERIFIED — Generating QR Pass TRC-9842'}
                    </span>
                    <span className="h-2 w-2 rounded-full bg-indigo-500 animate-ping" aria-hidden="true" />
                  </div>
                </motion.div>
              )}

              {demoStage === 5 && (
                <RecoveryPassCard
                  title="Sony WH-1000XM4 Headphones"
                  recoveryCode="TRC-9842"
                  pickupPoint="Campus Security Office / Main Desk"
                  markedRecovered={markedRecoveredLocal}
                  onMarkRecovered={handleConfirmRecovered}
                />
              )}
            </AnimatePresence>
          )}

          {/* ==================== INTERACTIVE USER MODE ==================== */}
          {mode === 'interactive' && (
            <AnimatePresence mode="wait">
              {/* STEP 1: AI Detective Match Engine */}
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-5"
                >
                  {/* Active Scan Progress */}
                  <div className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Radar
                          className={`h-5 w-5 text-indigo-600 ${!scanComplete ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <h2 className="font-display text-base font-bold text-slate-900">
                          {scanComplete
                            ? 'AI Detective Match Engine • Match Locked'
                            : 'AI Detective Match Engine • Cross-Matching Vault Records...'}
                        </h2>
                      </div>
                      <span className="font-mono-tech text-xs font-bold text-indigo-700">
                        {scanProgress}%
                      </span>
                    </div>
                    <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-emerald-500"
                        animate={{ width: `${scanProgress}%` }}
                        transition={{ duration: 0.15 }}
                      />
                    </div>
                  </div>

                  {/* Match Breakdown Card */}
                  {scanComplete && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                        <div>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-200">
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            Vault Match Found ({breakdown.matchedVaultId})
                          </span>
                          <p className="mt-1.5 text-xs text-slate-500">
                            {breakdown.matchedLocation} • {breakdown.matchedTime}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-indigo-600 px-4 py-2 text-center text-white shadow-sm">
                          <span className="block text-[10px] font-semibold uppercase tracking-wider text-indigo-100">
                            Overall Confidence
                          </span>
                          <span className="font-mono-tech text-2xl font-extrabold">
                            {breakdown.overall}%
                          </span>
                        </div>
                      </div>

                      {/* Side-by-Side Comparison */}
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-3">
                          <span className="text-[11px] font-bold uppercase text-amber-700">
                            Reported Lost Item
                          </span>
                          <ItemIllustration
                            kind={activeCase.visualKind}
                            imageDataUrl={activeCase.imageDataUrl}
                            variant="lost"
                            className="mt-2 h-36 w-full rounded-xl"
                          />
                        </div>
                        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/40 p-3">
                          <span className="text-[11px] font-bold uppercase text-emerald-700">
                            Matched Vault Deposit
                          </span>
                          <ItemIllustration
                            kind={activeCase.visualKind}
                            variant="found"
                            className="mt-2 h-36 w-full rounded-xl"
                          />
                        </div>
                      </div>

                      {/* 3 Breakdown Metrics */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {[
                          { label: 'Visual Similarity', value: breakdown.visualSimilarity },
                          { label: 'Description Match', value: breakdown.descriptionMatch },
                          { label: 'Time-Location Overlap', value: breakdown.timeLocationOverlap },
                        ].map((metric) => (
                          <div
                            key={metric.label}
                            className="rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                          >
                            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                              <span>{metric.label}</span>
                              <span className="font-mono-tech font-bold text-indigo-700">
                                {metric.value}%
                              </span>
                            </div>
                            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${metric.value}%` }}
                                transition={{ duration: 0.65 }}
                                className="h-full rounded-full bg-indigo-600"
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <p className="text-xs text-slate-500">
                          {breakdown.finderNoteSummary}
                        </p>
                        <button
                          type="button"
                          onClick={() => setStep(2)}
                          className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700 cursor-pointer"
                        >
                          <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
                          Proceed to Verification Gate →
                        </button>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {/* STEP 2: AI Detective Ownership Verification Gate */}
              {step === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 bg-indigo-50/60 px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-white">
                        <Bot className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h2 className="font-display text-sm font-bold text-slate-900">
                          Step 2: AI Detective Ownership Verification Gate
                        </h2>
                        <p className="text-[11px] text-slate-600">
                          Prevents false claims by verifying private vault traits known only to the owner.
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tech text-[11px] font-bold text-indigo-700">
                      Q{Math.min(currentQIndex + 1, questions.length)}/{questions.length}
                    </span>
                  </div>

                  {/* Chat Transcript */}
                  <div className="h-72 overflow-y-auto p-4 sm:p-5 space-y-3 bg-slate-50/50">
                    {messages.map((msg) => (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        {msg.sender !== 'user' && (
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white ${msg.sender === 'system-error'
                              ? 'bg-amber-500'
                              : msg.verified
                                ? 'bg-emerald-600'
                                : 'bg-indigo-600'
                              }`}
                          >
                            {msg.sender === 'system-error' ? (
                              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                            ) : msg.verified ? (
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Bot className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>
                        )}

                        <div
                          className={`max-w-md rounded-2xl px-4 py-2.5 text-sm shadow-2xs ${msg.sender === 'user'
                            ? 'rounded-tr-xs bg-indigo-600 text-white'
                            : msg.sender === 'system-error'
                              ? 'rounded-tl-xs border border-amber-300 bg-amber-50 text-amber-900 font-medium'
                              : msg.verified
                                ? 'rounded-tl-xs border border-emerald-200 bg-emerald-50 text-emerald-900 font-semibold'
                                : 'rounded-tl-xs border border-slate-200 bg-white text-slate-800'
                            }`}
                        >
                          {msg.text}
                        </div>

                        {msg.sender === 'user' && (
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
                            <User className="h-4 w-4" aria-hidden="true" />
                          </span>
                        )}
                      </motion.div>
                    ))}

                    {agentTyping && (
                      <div className="flex items-center gap-2 text-xs text-slate-500 pl-10">
                        <span className="h-2 w-2 rounded-full bg-indigo-500 animate-bounce" />
                        Detective Agent checking private vault hash...
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Quick-Fill Hint Pills + Input Bar */}
                  <div className="border-t border-slate-100 bg-white p-4 space-y-3">
                    {!verificationPassed && questions[currentQIndex] && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold text-slate-500">
                          Try answer:
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSendAnswer(questions[currentQIndex].sampleAnswer)}
                          className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                        >
                          “{questions[currentQIndex].sampleAnswer}”
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSendAnswer(
                              ['Unrelated neon green sticker', 'Unknown plastic decoy', 'Completely wrong claim xyz'].find(
                                (candidate) =>
                                  !questions[currentQIndex].expectedKeywords.some((kw) =>
                                    candidate.toLowerCase().includes(kw.toLowerCase())
                                  )
                              ) ?? 'Mismatched claim xyz-999'
                            )
                          }
                          className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 cursor-pointer"
                        >
                          Test Wrong Claim
                        </button>
                      </div>
                    )}

                    {verificationPassed ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                        <span className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                          <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                          Ownership Verified (100% match)! Ready for pickup pass.
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep(3)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 cursor-pointer"
                        >
                          Generate Secure Recovery Pass →
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <label htmlFor="detective-chat-input" className="visually-hidden">
                          Answer detective security question
                        </label>
                        <input
                          id="detective-chat-input"
                          type="text"
                          value={userInput}
                          onChange={(e) => setUserInput(e.target.value)}
                          onKeyDown={handleChatKeyDown}
                          enterKeyHint="send"
                          placeholder="Type your ownership verification answer..."
                          className="flex-1 min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20"
                        />
                        <button
                          type="button"
                          onClick={() => handleSendAnswer()}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          <Send className="h-4 w-4" aria-hidden="true" />
                          Verify
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* STEP 3: Secure Recovery Pass */}
              {step === 3 && (
                <RecoveryPassCard
                  title={activeCase.title}
                  recoveryCode={recoveryCode}
                  pickupPoint={pickupPoint}
                  markedRecovered={markedRecoveredLocal}
                  verifiedAccount={Boolean(activeCase.verifiedAccount || currentUser)}
                  ownerName={activeCase.reportedBy ?? currentUser?.name}
                  onMarkRecovered={handleConfirmRecovered}
                />
              )}
            </AnimatePresence>
          )}
        </div>
      </div>
    </dialog>
  )
}

interface RecoveryPassCardProps {
  title: string
  recoveryCode: string
  pickupPoint: string
  markedRecovered: boolean
  verifiedAccount?: boolean
  ownerName?: string
  onMarkRecovered: () => void
}

const RecoveryPassCard: React.FC<RecoveryPassCardProps> = ({
  title,
  recoveryCode,
  pickupPoint,
  markedRecovered,
  verifiedAccount = false,
  ownerName,
  onMarkRecovered,
}) => {
  return (
    <motion.div
      key="step-3-pass"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="relative rounded-3xl p-[2px] bg-gradient-to-r from-indigo-500 via-emerald-500 to-indigo-500 shadow-xl"
    >
      <div className="rounded-[22px] bg-white p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {markedRecovered ? 'RECOVERED & CLOSED' : 'VERIFIED RECOVERY PASS'}
                </span>
                {verifiedAccount && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3 text-[#10B981]" aria-hidden="true" />
                    Verified Account{ownerName ? ` • ${ownerName}` : ''}
                  </span>
                )}
              </div>
              <h2 className="mt-1 font-display text-lg font-extrabold text-slate-900">
                {title}
              </h2>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Authorization Code
            </span>
            <p className="font-mono-tech text-2xl font-extrabold tracking-wider text-indigo-700">
              {recoveryCode}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-12 items-center">
          <div className="sm:col-span-4 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <RecoveryQrCode code={recoveryCode} size={126} />
            <span className="mt-2 font-mono-tech text-[11px] font-semibold text-slate-500">
              SCAN AT SECURITY DESK
            </span>
          </div>

          <div className="sm:col-span-8 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <MapPin className="h-4.5 w-4.5 text-indigo-600 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Designated Secure Meeting Point
                  </span>
                  <p className="text-sm font-bold text-slate-900">{pickupPoint}</p>
                </div>
              </div>
              <p className="text-xs text-slate-600 pl-7">
                Present this digital pass and photo ID to release the item from Vault Custody. Pass expires in 24 hours.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Zero scam risk • 100% ownership confirmed
              </span>

              <button
                type="button"
                onClick={onMarkRecovered}
                disabled={markedRecovered}
                className={`inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition ${markedRecovered
                  ? 'bg-emerald-100 text-emerald-800 cursor-default'
                  : 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 cursor-pointer'
                  }`}
              >
                <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
                {markedRecovered ? 'Marked as Recovered ✓' : 'Mark as Recovered'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

