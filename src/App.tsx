import { useMemo, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { ShieldCheck } from 'lucide-react'
import { AgenticWorkflowModal, ModalMode } from './components/AgenticWorkflowModal'
import { AuthGate, TRACEAI_AUTH_USER_KEY } from './components/AuthGate'
import { FloatingDemoTrigger } from './components/FloatingDemoTrigger'
import { HeroScanner } from './components/HeroScanner'
import { LiveCasesFeed } from './components/LiveCasesFeed'
import {
  FoundSubmissionPayload,
  LostSubmissionPayload,
  ReportWorkspace,
  WorkspaceTab,
} from './components/ReportWorkspace'
import { TopNavBar } from './components/TopNavBar'
import { HUB_ZONES, INITIAL_CASES, INITIAL_NOTIFICATIONS } from './data/mockCases'
import { HubZone, LostFoundCase, NotificationAlert, TraceUser } from './types'
import { generateDynamicVerification } from './utils/aiVisionExtractor'

export function App() {
  const [selectedZone, setSelectedZone] = useState<HubZone>('Campus Hub')
  const [cases, setCases] = useState<LostFoundCase[]>(INITIAL_CASES)
  const [notifications, setNotifications] = useState<NotificationAlert[]>(INITIAL_NOTIFICATIONS)
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('lost')

  // Auth gate state persisted in localStorage under 'traceai_authenticated_user'
  const [currentUser, setCurrentUser] = useState<TraceUser | null>(() => {
    try {
      const saved = window.localStorage.getItem(TRACEAI_AUTH_USER_KEY)
      return saved ? (JSON.parse(saved) as TraceUser) : null
    } catch {
      return null
    }
  })

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<ModalMode>('interactive')
  const [modalCaseId, setModalCaseId] = useState<string>('CASE-9842')
  const [liveStatusMessage, setLiveStatusMessage] = useState('')

  // Compute dynamic hub counters anchored to baseline: 12 Active Investigations, 342 Recovered
  const { activeCount, recoveredCount } = useMemo(() => {
    const initialActive = INITIAL_CASES.filter((c) => c.status !== 'Recovered').length
    const initialRecovered = INITIAL_CASES.filter((c) => c.status === 'Recovered').length
    const currentActive = cases.filter((c) => c.status !== 'Recovered').length
    const currentRecovered = cases.filter((c) => c.status === 'Recovered').length

    return {
      activeCount: Math.max(0, 12 + (currentActive - initialActive)),
      recoveredCount: Math.max(0, 342 + (currentRecovered - initialRecovered)),
    }
  }, [cases])

  const activeModalCase = useMemo(() => {
    return cases.find((c) => c.id === modalCaseId) ?? cases[0]
  }, [cases, modalCaseId])

  const scrollToWorkspace = (tab: WorkspaceTab) => {
    setWorkspaceTab(tab)
    const el = document.getElementById('report-workspace')
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleStartDemo = () => {
    setModalCaseId('CASE-9842')
    setModalMode('demo')
    setModalOpen(true)
    setLiveStatusMessage('Started 30-second interactive walkthrough demo.')
  }

  const handleNotificationClick = (alert: NotificationAlert) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === alert.id ? { ...n, unread: false } : n))
    )
    setModalCaseId(alert.caseId)
    setModalMode('interactive')
    setModalOpen(true)
    setLiveStatusMessage(`Opened verification panel for ${alert.caseId}.`)
  }

  const handleDismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
  }

  const handleSignOut = () => {
    setCurrentUser(null)
    try {
      window.localStorage.removeItem(TRACEAI_AUTH_USER_KEY)
    } catch {
      // Ignore storage errors
    }
    setLiveStatusMessage('Logged out. Access gate locked.')
  }

  const handleSubmitLost = (payload: LostSubmissionPayload) => {
    const zoneInfo = HUB_ZONES.find((z) => z.id === selectedZone) ?? HUB_ZONES[0]
    const randomNum = Math.floor(9850 + Math.random() * 140)
    const newId = `CASE-${randomNum}`
    const recoveryCode = `TRC-${randomNum}`

    const resolvedTags =
      payload.extractedTags.length > 0
        ? payload.extractedTags
        : [
            { label: 'Category', value: payload.category },
            { label: 'Zone', value: payload.location },
          ]

    const dynamicMatch = generateDynamicVerification({
      title: payload.title,
      category: payload.category,
      location: payload.location,
      timeLabel: payload.timeLost,
      details: payload.details,
      extractedTags: resolvedTags,
    })

    const newCase: LostFoundCase = {
      id: newId,
      title: payload.title,
      category: payload.category,
      visualKind: payload.visualKind,
      location: `${payload.location} • Zone 2`,
      zone: selectedZone,
      timeReported: payload.timeLost,
      status: 'Match Found',
      matchConfidence: dynamicMatch.matchConfidence,
      description:
        payload.details || `Reported lost at ${payload.location} (${selectedZone}).`,
      extractedTags: resolvedTags,
      imageDataUrl: payload.imageDataUrl,
      isUserSubmitted: true,
      reportedBy: payload.reporterName,
      reporterContact: payload.reporterContact,
      verifiedAccount: payload.verifiedAccount,
      matchBreakdown: dynamicMatch.matchBreakdown,
      verificationQuestions: dynamicMatch.verificationQuestions,
      recoveryCode,
      pickupPoint: zoneInfo.pickupDesk,
    }

    setCases((prev) => [newCase, ...prev])
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        caseId: newId,
        title: 'AI Match Discovered',
        message: `Detective Agent: ${dynamicMatch.matchConfidence}% match found for ${payload.title} in ${payload.location}`,
        timestamp: 'Just now',
        confidence: dynamicMatch.matchConfidence,
        unread: true,
      },
      ...prev,
    ])
    setModalCaseId(newId)
    setModalMode('interactive')
    setModalOpen(true)
    setLiveStatusMessage(
      `Submitted ${payload.title}. AI Detective discovered a ${dynamicMatch.matchConfidence}% vault match.`
    )
  }

  const handleSubmitFound = (payload: FoundSubmissionPayload) => {
    const zoneInfo = HUB_ZONES.find((z) => z.id === selectedZone) ?? HUB_ZONES[0]
    const randomNum = Math.floor(9850 + Math.random() * 140)
    const newId = `CASE-${randomNum}`

    const dynamicMatch = generateDynamicVerification({
      title: payload.title,
      category: payload.category,
      location: payload.location,
      timeLabel: payload.timeFound,
      privateDetails: payload.privateDetails,
      extractedTags: payload.extractedTags,
    })

    const newFoundCase: LostFoundCase = {
      id: newId,
      title: `${payload.title} (Vault Deposit)`,
      category: payload.category,
      visualKind: payload.visualKind,
      location: `${payload.location} • Vault`,
      zone: selectedZone,
      timeReported: payload.timeFound,
      status: 'Investigating',
      description: `Safely deposited at ${payload.location}. Private verification traits encrypted for owner gate.`,
      extractedTags: payload.extractedTags,
      imageDataUrl: payload.imageDataUrl,
      isUserSubmitted: true,
      reportedBy: payload.reporterName,
      reporterContact: payload.reporterContact,
      verifiedAccount: payload.verifiedAccount,
      matchBreakdown: dynamicMatch.matchBreakdown,
      verificationQuestions: dynamicMatch.verificationQuestions,
      recoveryCode: `TRC-${randomNum}`,
      pickupPoint: zoneInfo.pickupDesk,
    }

    setCases((prev) => [newFoundCase, ...prev])
    setLiveStatusMessage(`Deposited ${payload.title} into the Detective Vault.`)
  }

  const handleInspectCase = (item: LostFoundCase) => {
    // Ensure investigating items have dynamic category/attribute-driven questions if clicked
    if (!item.verificationQuestions) {
      const zoneInfo = HUB_ZONES.find((z) => z.id === item.zone) ?? HUB_ZONES[0]
      const dynamicMatch = generateDynamicVerification({
        title: item.title,
        category: item.category,
        location: item.location.split('•')[0].trim(),
        timeLabel: item.timeReported,
        details: item.description,
        extractedTags: item.extractedTags,
      })

      setCases((prev) =>
        prev.map((c) =>
          c.id === item.id
            ? {
                ...c,
                matchConfidence: dynamicMatch.matchConfidence,
                matchBreakdown: dynamicMatch.matchBreakdown,
                verificationQuestions: dynamicMatch.verificationQuestions,
                recoveryCode: `TRC-${c.id.slice(-4)}`,
                pickupPoint: zoneInfo.pickupDesk,
              }
            : c
        )
      )
    }

    setModalCaseId(item.id)
    setModalMode('interactive')
    setModalOpen(true)
  }

  const handleVerifiedCase = (caseId: string) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId && c.status !== 'Recovered'
          ? { ...c, status: 'Verified Claim' }
          : c
      )
    )
    setLiveStatusMessage(`Ownership verified for case ${caseId}. Recovery pass ready.`)
  }

  const handleMarkRecovered = (caseId: string) => {
    setCases((prev) =>
      prev.map((c) => (c.id === caseId ? { ...c, status: 'Recovered' } : c))
    )
    setNotifications((prev) =>
      prev.filter((n) => n.caseId !== caseId)
    )
    setLiveStatusMessage(`Case ${caseId} marked as Recovered.`)
  }

  if (!currentUser) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthGate
          onAuthenticated={(user) => {
            setCurrentUser(user)
            setLiveStatusMessage(`Authenticated as ${user.email}. Welcome to TraceAI.`)
          }}
        />
      </MotionConfig>
    )
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-alabaster-canvas text-[#0F172A]">
        {/* Centralized Screen Reader Status Announcer */}
        <div role="status" aria-live="polite" className="visually-hidden">
          {liveStatusMessage}
        </div>

        <TopNavBar
          selectedZone={selectedZone}
          onSelectZone={setSelectedZone}
          activeCount={activeCount}
          recoveredCount={recoveredCount}
          matchRate="98.4%"
          notifications={notifications}
          onNotificationClick={handleNotificationClick}
          onDismissNotification={handleDismissNotification}
          onStartDemo={handleStartDemo}
          currentUser={currentUser}
          onSignOut={handleSignOut}
        />

        <main id="main-content" tabIndex={-1}>
          <HeroScanner
            selectedZone={selectedZone}
            onReportLost={() => scrollToWorkspace('lost')}
            onReportFound={() => scrollToWorkspace('found')}
          />

          <ReportWorkspace
            activeTab={workspaceTab}
            onTabChange={setWorkspaceTab}
            selectedZone={selectedZone}
            cases={cases}
            currentUser={currentUser}
            onSubmitLost={handleSubmitLost}
            onSubmitFound={handleSubmitFound}
          />

          <LiveCasesFeed
            cases={cases}
            selectedZone={selectedZone}
            onSelectZone={setSelectedZone}
            onInspectCase={handleInspectCase}
          />
        </main>

        <footer className="border-t border-indigo-100/80 bg-white/85 backdrop-blur-md py-8 text-xs text-[#64748B]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 font-bold text-[#0F172A]">
              <ShieldCheck className="h-4 w-4 text-[#4F46E5]" aria-hidden="true" />
              TraceAI — Autonomous Lost &amp; Found Detective Platform
            </div>
            <p className="text-[#475569]">
              Privacy-first verification gate • Finder security clues never exposed publicly.
            </p>
          </div>
        </footer>

        <FloatingDemoTrigger onClick={handleStartDemo} />

        <AgenticWorkflowModal
          isOpen={modalOpen}
          mode={modalMode}
          activeCase={activeModalCase}
          currentUser={currentUser}
          onClose={() => setModalOpen(false)}
          onVerifiedCase={handleVerifiedCase}
          onMarkRecovered={handleMarkRecovered}
        />
      </div>
    </MotionConfig>
  )
}

export default App
