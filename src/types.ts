export type HubZone = 'Campus Hub' | 'City Transit' | 'Public Arena'

export type ItemCategory =
  | 'Electronics'
  | 'Bags'
  | 'Keys & Wallets'
  | 'ID Cards'
  | 'Clothing'
  | 'Personal Items'

export type CaseStatus =
  | 'Investigating'
  | 'Match Found'
  | 'Verified Claim'
  | 'Recovered'

export type ItemVisualKind =
  | 'headphones'
  | 'airpods'
  | 'backpack'
  | 'keys'
  | 'bottle'
  | 'wallet'
  | 'idcard'
  | 'jacket'
  | 'laptop-charger'
  | 'glasses'

export interface ExtractedTag {
  label: string
  value: string
}

export interface VerificationQuestion {
  id: string
  question: string
  expectedKeywords: string[]
  sampleAnswer: string
  verifiedReply: string
}

export interface MatchBreakdown {
  overall: number
  visualSimilarity: number
  descriptionMatch: number
  timeLocationOverlap: number
  matchedVaultId: string
  matchedLocation: string
  matchedTime: string
  finderNoteSummary: string
}

export type UserRole = 'User / Commuter' | 'Security / Hub Staff'

export interface TraceUser {
  id: string
  name: string
  email: string
  phone: string
  identifier: string
  role: UserRole
  verifiedBadge: 'Verified Member' | 'Hub Admin'
  initials: string
}

export interface LostFoundCase {
  id: string
  title: string
  category: ItemCategory
  visualKind: ItemVisualKind
  location: string
  zone: HubZone
  timeReported: string
  status: CaseStatus
  matchConfidence?: number
  description: string
  extractedTags: ExtractedTag[]
  matchBreakdown?: MatchBreakdown
  verificationQuestions?: VerificationQuestion[]
  recoveryCode?: string
  pickupPoint?: string
  imageDataUrl?: string
  isUserSubmitted?: boolean
  reportedBy?: string
  reporterContact?: string
  verifiedAccount?: boolean
}

export interface NotificationAlert {
  id: string
  caseId: string
  title: string
  message: string
  timestamp: string
  confidence: number
  unread: boolean
}

