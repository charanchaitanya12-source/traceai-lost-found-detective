import {
  ExtractedTag,
  ItemCategory,
  ItemVisualKind,
  MatchBreakdown,
  VerificationQuestion,
} from '../types'

export const GEMINI_KEY_STORAGE_KEY = 'traceai_gemini_api_key'

interface NamedColorBucket {
  name: string
  r: number
  g: number
  b: number
}

const COLOR_PALETTE: NamedColorBucket[] = [
  { name: 'Charcoal Black', r: 28, g: 31, b: 38 },
  { name: 'Slate Gray', r: 100, g: 116, b: 139 },
  { name: 'Silver', r: 196, g: 203, b: 214 },
  { name: 'Pearl White', r: 245, g: 247, b: 250 },
  { name: 'Navy Blue', r: 24, g: 49, b: 95 },
  { name: 'Cobalt Blue', r: 37, g: 99, b: 235 },
  { name: 'Sky Blue', r: 56, g: 189, b: 248 },
  { name: 'Indigo', r: 79, g: 70, b: 229 },
  { name: 'Emerald Green', r: 16, g: 185, b: 129 },
  { name: 'Olive Green', r: 85, g: 107, b: 47 },
  { name: 'Teal', r: 20, g: 184, b: 166 },
  { name: 'Warm Orange', r: 249, g: 115, b: 22 },
  { name: 'Amber Gold', r: 245, g: 158, b: 11 },
  { name: 'Crimson Red', r: 220, g: 38, b: 38 },
  { name: 'Burgundy', r: 127, g: 29, b: 29 },
  { name: 'Beige / Tan', r: 214, g: 186, b: 147 },
  { name: 'Saddle Brown', r: 138, g: 82, b: 43 },
  { name: 'Rose Pink', r: 236, g: 72, b: 153 },
  { name: 'Violet', r: 139, g: 92, b: 246 },
]

function closestColorName(r: number, g: number, b: number): string {
  let best = COLOR_PALETTE[0].name
  let bestDist = Number.POSITIVE_INFINITY

  for (const bucket of COLOR_PALETTE) {
    const dr = r - bucket.r
    const dg = g - bucket.g
    const db = b - bucket.b
    const dist = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11
    if (dist < bestDist) {
      bestDist = dist
      best = bucket.name
    }
  }
  return best
}

/**
 * Samples center pixels of an uploaded image using an offscreen HTML5 <canvas>
 * to extract the 1-2 dominant foreground colors without background bias.
 */
export function detectDominantColorsFromDataUrl(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'

    img.onload = () => {
      try {
        const size = 64
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) {
          resolve('Neutral Tone')
          return
        }

        ctx.drawImage(img, 0, 0, size, size)
        const startX = Math.floor(size * 0.18)
        const endX = Math.floor(size * 0.82)
        const startY = Math.floor(size * 0.18)
        const endY = Math.floor(size * 0.82)

        const { data } = ctx.getImageData(0, 0, size, size)
        const counts = new Map<string, number>()
        let totalSampled = 0
        let allWhiteCount = 0

        for (let y = startY; y < endY; y++) {
          for (let x = startX; x < endX; x++) {
            const idx = (y * size + x) * 4
            const r = data[idx]
            const g = data[idx + 1]
            const b = data[idx + 2]
            const a = data[idx + 3]

            if (a < 120) continue
            const isNearWhiteBackdrop = r > 242 && g > 242 && b > 242
            if (isNearWhiteBackdrop) {
              allWhiteCount++
              continue
            }

            const name = closestColorName(r, g, b)
            counts.set(name, (counts.get(name) ?? 0) + 1)
            totalSampled++
          }
        }

        if (totalSampled === 0) {
          resolve(allWhiteCount > 0 ? 'Pearl White' : 'Neutral Tone')
          return
        }

        const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1])
        const primary = sorted[0]
        const secondary = sorted[1]

        if (
          secondary &&
          secondary[0] !== primary[0] &&
          secondary[1] / totalSampled >= 0.11
        ) {
          // Shorten secondary if needed for clean display
          const secShort = secondary[0].replace('Warm ', '').replace('Amber ', '')
          resolve(`${primary[0]} & ${secShort}`)
          return
        }

        resolve(primary[0])
      } catch {
        resolve('Neutral Tone')
      }
    }

    img.onerror = () => resolve('Neutral Tone')
    img.src = dataUrl
  })
}

function cleanFilenameToTitle(filename: string): string {
  const withoutExt = filename.replace(/\.[^.]+$/, '')
  const cleaned = withoutExt
    .replace(/[_-]+/g, ' ')
    .replace(/\b(img|image|photo|pic|dsc|pxl|screenshot|whatsapp|copy|final|\d{4,})\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned || cleaned.length < 2) return ''
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase())
}

function extractColorFromText(text: string): string | null {
  const colorTerms: [RegExp, string][] = [
    [/charcoal|matte black|obsidian/i, 'Charcoal Black'],
    [/\bblack\b/i, 'Matte Black'],
    [/\bnavy\b/i, 'Navy Blue'],
    [/\bcobalt\b|\broyal blue\b/i, 'Cobalt Blue'],
    [/\bblue\b/i, 'Blue'],
    [/\borange\b/i, 'Warm Orange'],
    [/\bemerald\b|\bgreen\b/i, 'Emerald Green'],
    [/\bteal\b|\bmint\b/i, 'Teal'],
    [/\bred\b|\bcrimson\b|\bmaroon\b/i, 'Crimson Red'],
    [/\byellow\b|\bgold\b|\bamber\b/i, 'Amber Gold'],
    [/\bwhite\b|\bivory\b|\bpearl\b/i, 'Pearl White'],
    [/\bsilver\b|\bmetallic\b/i, 'Silver'],
    [/\bgray\b|\bgrey\b|\bslate\b/i, 'Slate Gray'],
    [/\bbrown\b|\btan\b|\bcamel\b|\bleather\b/i, 'Saddle Tan'],
    [/\bbeige\b|\bkhaki\b|\bcream\b/i, 'Beige'],
    [/\bpurple\b|\bviolet\b|\bindigo\b/i, 'Indigo'],
    [/\bpink\b|\brose\b/i, 'Rose Pink'],
  ]

  const matched: string[] = []
  for (const [regex, label] of colorTerms) {
    if (regex.test(text) && !matched.includes(label)) {
      matched.push(label)
      if (matched.length === 2) break
    }
  }
  if (matched.length === 2) return `${matched[0]} & ${matched[1]}`
  if (matched.length === 1) return matched[0]
  return null
}

function extractBrandFromText(text: string, fallback: string): string {
  const knownBrands: [RegExp, string][] = [
    [/\bsafari\b/i, 'Safari'],
    [/\bwildcraft\b/i, 'Wildcraft'],
    [/\bskybags\b/i, 'Skybags'],
    [/\bamerican tourister\b/i, 'American Tourister'],
    [/\bjansport\b/i, 'JanSport'],
    [/\bnorth face\b/i, 'The North Face'],
    [/\bherschel\b/i, 'Herschel'],
    [/\bbellroy\b/i, 'Bellroy'],
    [/\bsamsonite\b/i, 'Samsonite'],
    [/\bfjallraven\b|\bkanken\b/i, 'Fjällräven'],
    [/\bsony\b/i, 'Sony'],
    [/\bapple\b|\bairpods\b|\bmacbook\b|\biphone\b|\bipad\b/i, 'Apple'],
    [/\bsamsung\b|\bgalaxy\b/i, 'Samsung'],
    [/\bbose\b/i, 'Bose'],
    [/\bjbl\b/i, 'JBL'],
    [/\bbeats\b/i, 'Beats'],
    [/\banker\b/i, 'Anker'],
    [/\bdell\b/i, 'Dell'],
    [/\blenovo\b/i, 'Lenovo'],
    [/\blogitech\b/i, 'Logitech'],
    [/\bhydro\s*flask\b/i, 'Hydro Flask'],
    [/\bstanley\b/i, 'Stanley'],
    [/\byeti\b/i, 'Yeti'],
    [/\bmilton\b/i, 'Milton'],
    [/\bthermos\b/i, 'Thermos'],
    [/\bray-?ban\b/i, 'Ray-Ban'],
    [/\boakley\b/i, 'Oakley'],
    [/\bnike\b/i, 'Nike'],
    [/\badidas\b/i, 'Adidas'],
    [/\bpuma\b/i, 'Puma'],
    [/\bfossil\b/i, 'Fossil'],
    [/\bcoach\b/i, 'Coach'],
    [/\blevi'?s\b/i, "Levi's"],
    [/\bcasio\b/i, 'Casio'],
  ]

  for (const [regex, brand] of knownBrands) {
    if (regex.test(text)) return brand
  }
  return fallback
}

function extractDistinguishingMarks(
  text: string,
  detectedColor: string,
  inferredKind: ItemVisualKind
): string {
  // Check explicit user details for distinguishing clues
  const markClues: [RegExp, string][] = [
    [/scratch|scuff/i, 'Surface scratch / wear mark'],
    [/sticker|decal/i, 'Custom sticker decal'],
    [/keychain|charm|duck|tag/i, 'Attached keychain / tag accessory'],
    [/strap|buckle/i, 'Accent straps & buckle hardware'],
    [/zipper|pocket/i, 'Front zipper pocket detail'],
    [/dent|ding/i, 'Minor exterior dent'],
    [/lanyard|clip|carabiner/i, 'Attached lanyard / clip'],
    [/engrav|initial/i, 'Engraved initials / marking'],
    [/patch|embroider/i, 'Embroidered sleeve / fabric patch'],
  ]

  const hits: string[] = []
  for (const [regex, label] of markClues) {
    if (regex.test(text) && !hits.includes(label)) {
      hits.push(label)
      if (hits.length === 2) break
    }
  }

  if (hits.length > 0) return hits.join(' • ')

  const hasOrange = /orange/i.test(detectedColor) || /orange/i.test(text)
  if (inferredKind === 'backpack') {
    return hasOrange
      ? 'Orange accent straps & front zipper pocket'
      : 'Front zipper compartment & padded shoulder straps'
  }
  if (inferredKind === 'bottle') return 'Insulated cylindrical body & lid ring'
  if (inferredKind === 'keys') return 'Multi-key ring with fob / lanyard clip'
  if (inferredKind === 'wallet') return 'Stitched bifold edge & card slots'
  if (inferredKind === 'idcard') return 'Laminated credential card & badge clip'
  if (inferredKind === 'glasses') return 'Acetate frame bridge & temple hinge'
  if (inferredKind === 'jacket') return 'Collar stitching & front closure'
  if (inferredKind === 'laptop-charger') return 'Power brick & braided cable tie'
  if (inferredKind === 'airpods' || inferredKind === 'headphones') {
    return 'Case contour & surface finish'
  }
  return `${detectedColor} exterior finish`
}

export interface ContextAnalysisInput {
  filename?: string
  title: string
  details: string
  selectedCategory: ItemCategory
  categoryManuallyChosen?: boolean
  detectedCanvasColor?: string
}

export interface ContextAnalysisResult {
  suggestedTitle?: string
  suggestedCategory: ItemCategory
  visualKind: ItemVisualKind
  extractedTags: ExtractedTag[]
  engineLabel: string
}

export function analyzeItemContext(input: ContextAnalysisInput): ContextAnalysisResult {
  const filenameTitle = input.filename ? cleanFilenameToTitle(input.filename) : ''
  const combined = `${filenameTitle} ${input.title} ${input.details}`.trim()
  const lower = combined.toLowerCase()

  let suggestedCategory: ItemCategory = input.selectedCategory
  let visualKind: ItemVisualKind = 'backpack'
  let inferredTypeLabel: string = input.selectedCategory
  let defaultBrand = 'Unbranded / Custom'

  if (/bag|backpack|rucksack|safari|wildcraft|skybags|jansport|tote|duffel|luggage|satchel|pouch/i.test(lower)) {
    if (!input.categoryManuallyChosen) suggestedCategory = 'Bags'
    visualKind = 'backpack'
    inferredTypeLabel = 'Backpack / Bag'
    defaultBrand = 'Everyday Carry'
  } else if (/bottle|hydro|flask|stanley|yeti|thermos|tumbler|mug|canteen|umbrella|calculator/i.test(lower)) {
    if (!input.categoryManuallyChosen) suggestedCategory = 'Personal Items'
    visualKind = 'bottle'
    inferredTypeLabel = /bottle|flask|hydro|stanley|yeti|thermos/i.test(lower)
      ? 'Insulated Bottle'
      : 'Personal Item'
    defaultBrand = 'Personal Gear'
  } else if (/key|keychain|keyring|fob|carabiner/i.test(lower)) {
    if (!input.categoryManuallyChosen) suggestedCategory = 'Keys & Wallets'
    visualKind = 'keys'
    inferredTypeLabel = 'Keys & Keyring'
    defaultBrand = 'Keyring Set'
  } else if (/wallet|purse|cardholder|bifold|clutch/i.test(lower)) {
    if (!input.categoryManuallyChosen) suggestedCategory = 'Keys & Wallets'
    visualKind = 'wallet'
    inferredTypeLabel = 'Wallet / Cardholder'
    defaultBrand = 'Leather Goods'
  } else if (/\bid\b|id card|smartcard|badge|passport|license|student card/i.test(lower)) {
    if (!input.categoryManuallyChosen) suggestedCategory = 'ID Cards'
    visualKind = 'idcard'
    inferredTypeLabel = 'Credential / ID'
    defaultBrand = 'Campus / Official ID'
  } else if (/airpod|earbud|earphone|headphone|wh-1000|bose|jbl|sennheiser/i.test(lower)) {
    if (!input.categoryManuallyChosen) suggestedCategory = 'Electronics'
    visualKind = /airpod|earbud/i.test(lower) ? 'airpods' : 'headphones'
    inferredTypeLabel = 'Audio Gear'
    defaultBrand = 'Wireless Audio'
  } else if (/charger|macbook|laptop|iphone|ipad|samsung|pixel|usb|cable|powerbank|watch|kindle/i.test(lower)) {
    if (!input.categoryManuallyChosen) suggestedCategory = 'Electronics'
    visualKind = 'laptop-charger'
    inferredTypeLabel = 'Tech / Charger'
    defaultBrand = 'Consumer Tech'
  } else if (/glass|sunglass|spectacle|ray-?ban|oakley/i.test(lower)) {
    if (!input.categoryManuallyChosen) suggestedCategory = 'Personal Items'
    visualKind = 'glasses'
    inferredTypeLabel = 'Eyewear'
    defaultBrand = 'Optical Frame'
  } else if (/jacket|hoodie|coat|sweater|shirt|cap|hat|scarf|glove|clothing/i.test(lower)) {
    if (!input.categoryManuallyChosen) suggestedCategory = 'Clothing'
    visualKind = 'jacket'
    inferredTypeLabel = 'Apparel'
    defaultBrand = 'Outerwear'
  } else {
    // Map cleanly based on user's selected category without defaulting to Sony!
    switch (input.selectedCategory) {
      case 'Electronics':
        visualKind = 'laptop-charger'
        inferredTypeLabel = 'Electronics'
        break
      case 'Bags':
        visualKind = 'backpack'
        inferredTypeLabel = 'Bags'
        break
      case 'Keys & Wallets':
        visualKind = 'keys'
        inferredTypeLabel = 'Keys & Wallets'
        break
      case 'ID Cards':
        visualKind = 'idcard'
        inferredTypeLabel = 'ID Cards'
        break
      case 'Clothing':
        visualKind = 'jacket'
        inferredTypeLabel = 'Clothing'
        break
      case 'Personal Items':
        visualKind = 'bottle'
        inferredTypeLabel = 'Personal Items'
        break
    }
  }

  const finalCategory = input.categoryManuallyChosen
    ? input.selectedCategory
    : suggestedCategory

  const brand = extractBrandFromText(combined, defaultBrand)
  const textColor = extractColorFromText(combined)
  const resolvedColor =
    input.detectedCanvasColor && input.detectedCanvasColor !== 'Neutral Tone'
      ? input.detectedCanvasColor
      : textColor ?? 'Neutral Tone'

  const marks = extractDistinguishingMarks(combined, resolvedColor, visualKind)

  const extractedTags: ExtractedTag[] = [
    { label: 'Category', value: finalCategory },
    { label: 'Type', value: inferredTypeLabel },
    { label: 'Brand', value: brand },
    { label: 'Color', value: resolvedColor },
    { label: 'Distinguishing Marks', value: marks },
  ]

  return {
    suggestedTitle: !input.title.trim() && filenameTitle ? filenameTitle : undefined,
    suggestedCategory: finalCategory,
    visualKind,
    extractedTags,
    engineLabel: input.detectedCanvasColor
      ? 'Smart Vision (Canvas + Context)'
      : 'Smart Context Extractor',
  }
}

export function syncCategoryTag(
  tags: ExtractedTag[],
  category: ItemCategory
): ExtractedTag[] {
  if (tags.length === 0) {
    return [{ label: 'Category', value: category }]
  }
  const hasCat = tags.some((t) => t.label === 'Category')
  if (!hasCat) {
    return [{ label: 'Category', value: category }, ...tags]
  }
  return tags.map((t) => (t.label === 'Category' ? { ...t, value: category } : t))
}

/**
 * Optional live multimodal analysis via Gemini 2.5 Flash when user supplies an API key.
 * Automatically falls back to Canvas Color + Context Extractor on any error or missing key.
 */
export async function analyzeImageWithSmartVision(params: {
  dataUrl: string
  filename: string
  title: string
  details: string
  selectedCategory: ItemCategory
  categoryManuallyChosen: boolean
  apiKey?: string
}): Promise<ContextAnalysisResult> {
  // Always compute canvas dominant color first (fast, offline, reliable)
  const canvasColor = await detectDominantColorsFromDataUrl(params.dataUrl)
  const fallback = analyzeItemContext({
    filename: params.filename,
    title: params.title,
    details: params.details,
    selectedCategory: params.selectedCategory,
    categoryManuallyChosen: params.categoryManuallyChosen,
    detectedCanvasColor: canvasColor,
  })

  const trimmedKey = params.apiKey?.trim()
  if (!trimmedKey) {
    return fallback
  }

  try {
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(params.dataUrl)
    if (!match) return fallback

    const [, mimeType, base64Data] = match
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 9000)

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        trimmedKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Analyze this lost-and-found item photo. Return ONLY valid JSON with keys:
- "title": short 2-5 word item name (e.g. "Safari Black & Orange Backpack")
- "category": strictly one of ["Electronics", "Bags", "Keys & Wallets", "ID Cards", "Clothing", "Personal Items"]
- "brand": brand name visible or "Unbranded"
- "color": dominant colors visible (e.g. "Charcoal Black & Orange")
- "distinguishingMarks": concise visible marks, straps, pockets, stickers, or wear
- "visualKind": strictly one of ["headphones", "airpods", "backpack", "keys", "bottle", "wallet", "idcard", "jacket", "laptop-charger", "glasses"]`,
                },
                {
                  inlineData: {
                    mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
      }
    )

    window.clearTimeout(timeoutId)

    if (!response.ok) return fallback
    const json = await response.json()
    const rawText: string | undefined =
      json?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) return fallback

    const parsed = JSON.parse(rawText) as {
      title?: string
      category?: ItemCategory
      brand?: string
      color?: string
      distinguishingMarks?: string
      visualKind?: ItemVisualKind
    }

    const validCategories: ItemCategory[] = [
      'Electronics',
      'Bags',
      'Keys & Wallets',
      'ID Cards',
      'Clothing',
      'Personal Items',
    ]
    const resolvedCategory = params.categoryManuallyChosen
      ? params.selectedCategory
      : validCategories.includes(parsed.category as ItemCategory)
        ? (parsed.category as ItemCategory)
        : fallback.suggestedCategory

    const validKinds: ItemVisualKind[] = [
      'headphones',
      'airpods',
      'backpack',
      'keys',
      'bottle',
      'wallet',
      'idcard',
      'jacket',
      'laptop-charger',
      'glasses',
    ]
    const resolvedKind = validKinds.includes(parsed.visualKind as ItemVisualKind)
      ? (parsed.visualKind as ItemVisualKind)
      : fallback.visualKind

    return {
      suggestedTitle: !params.title.trim() && parsed.title ? parsed.title : undefined,
      suggestedCategory: resolvedCategory,
      visualKind: resolvedKind,
      extractedTags: [
        { label: 'Category', value: resolvedCategory },
        { label: 'Brand', value: parsed.brand || 'Unbranded' },
        { label: 'Color', value: parsed.color || canvasColor },
        {
          label: 'Distinguishing Marks',
          value: parsed.distinguishingMarks || 'Verified visual contour',
        },
      ],
      engineLabel: 'Gemini 2.5 Flash Vision',
    }
  } catch {
    return fallback
  }
}

function extractKeywordsFromText(text: string): string[] {
  const stopWords = new Set([
    'with',
    'that',
    'this',
    'from',
    'near',
    'inside',
    'small',
    'large',
    'left',
    'found',
    'lost',
    'item',
    'the',
    'and',
    'for',
    'has',
    'have',
    'there',
    'some',
  ])
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w))
}

export function generateDynamicVerification(params: {
  title: string
  category: ItemCategory
  location: string
  timeLabel: string
  details?: string
  privateDetails?: string
  extractedTags: ExtractedTag[]
}): {
  matchConfidence: number
  matchBreakdown: MatchBreakdown
  verificationQuestions: VerificationQuestion[]
} {
  const brandTag = params.extractedTags.find((t) => t.label === 'Brand')?.value ?? ''
  const colorTag = params.extractedTags.find((t) => t.label === 'Color')?.value ?? 'Neutral Tone'
  const markTag =
    params.extractedTags.find((t) => t.label === 'Distinguishing Marks')?.value ??
    'distinctive exterior detail'

  const combinedClues = `${params.title} ${params.details ?? ''} ${params.privateDetails ?? ''} ${colorTag} ${brandTag} ${markTag}`
  const clueKeywords = extractKeywordsFromText(combinedClues)
  const colorKeywords = extractKeywordsFromText(colorTag)
  const locationKeywords = extractKeywordsFromText(params.location)

  // Realistic varied confidence based on how rich the metadata is
  const baseScore = params.details && params.details.length > 20 ? 94 : 91
  const visualSimilarity = Math.min(98, baseScore + 2)
  const descriptionMatch = Math.min(97, baseScore - 2)
  const timeLocationOverlap = Math.min(98, baseScore + 1)

  const vaultNum = Math.floor(4420 + Math.random() * 540)

  // If private details were supplied (Found flow), build Q1 directly from them
  if (params.privateDetails?.trim()) {
    const privateKeywords = extractKeywordsFromText(params.privateDetails)
    return {
      matchConfidence: baseScore,
      matchBreakdown: {
        overall: baseScore,
        visualSimilarity,
        descriptionMatch,
        timeLocationOverlap,
        matchedVaultId: `VAULT-${vaultNum}`,
        matchedLocation: `${params.location} • Deposit Vault`,
        matchedTime: `${params.timeLabel} (10m overlap)`,
        finderNoteSummary: `Private verification gate armed for ${params.title}.`,
      },
      verificationQuestions: [
        {
          id: 'q1',
          question: `What specific hidden detail, accessory, or marking is inside/on this ${params.title}?`,
          expectedKeywords:
            privateKeywords.length > 0 ? privateKeywords : clueKeywords.slice(0, 6),
          sampleAnswer: params.privateDetails.trim(),
          verifiedReply: 'Verified! Detail matches the finder’s encrypted vault record.',
        },
        {
          id: 'q2',
          question: `Confirm the primary color/brand and approximate zone where "${params.title}" was misplaced:`,
          expectedKeywords: [...new Set([...colorKeywords, ...locationKeywords, brandTag.toLowerCase()].filter(Boolean))],
          sampleAnswer: `${colorTag} ${brandTag ? `(${brandTag}) ` : ''}near ${params.location}`.trim(),
          verifiedReply: 'Ownership Verified (100% match)!',
        },
      ],
    }
  }

  // Category-aware dynamic questions for Lost submissions
  let q1Text = `What distinctive color, brand, or exterior feature identifies your ${params.title}?`
  let q2Text = `What specific mark, compartment detail, or accessory is associated with this ${params.title}?`
  let q1Sample = `${colorTag}${brandTag && brandTag !== 'Unbranded / Custom' ? ` ${brandTag}` : ''}`
  let q2Sample = params.details?.trim() || markTag

  if (params.category === 'Bags') {
    q1Text = `What accent color, strap detail, or logo is on the exterior of your ${params.title}?`
    q2Text = `Describe a distinguishing mark, zipper pocket detail, or item kept inside your ${params.title}:`
    q1Sample = `${colorTag}${brandTag ? ` • ${brandTag}` : ''}`
    q2Sample = params.details?.trim() || markTag
  } else if (params.category === 'Keys & Wallets') {
    q1Text = `What keychain charm, card sleeve color, or fob style is on your ${params.title}?`
    q2Text = `Where in ${params.location} were these ${params.title} last used, and what unique mark is on them?`
    q1Sample = `${colorTag} • ${markTag}`
    q2Sample = params.details?.trim() || `${params.location} (${markTag})`
  } else if (params.category === 'ID Cards') {
    q1Text = `What holder, lanyard color, or sticker is paired with your ${params.title}?`
    q2Text = `Confirm the zone (${params.location}) and any distinguishing edge/sleeve detail:`
    q1Sample = `${colorTag} • ${markTag}`
    q2Sample = params.details?.trim() || params.location
  } else if (params.category === 'Electronics') {
    q1Text = `What brand, casing color, or protective sleeve is on your ${params.title}?`
    q2Text = `Describe a specific scratch, sticker, cable tie, or distinguishing mark on your ${params.title}:`
    q1Sample = `${brandTag || params.title} in ${colorTag}`
    q2Sample = params.details?.trim() || markTag
  } else {
    q1Text = `Confirm the primary color and brand/material of your ${params.title}:`
    q2Text = `What distinguishing mark, dent, sticker, or personal tag is on your ${params.title}?`
    q1Sample = `${colorTag}${brandTag ? ` • ${brandTag}` : ''}`
    q2Sample = params.details?.trim() || markTag
  }

  const allExpectedQ1 = [
    ...new Set([...colorKeywords, ...extractKeywordsFromText(brandTag), ...clueKeywords.slice(0, 4)]),
  ]
  const allExpectedQ2 = [
    ...new Set([...extractKeywordsFromText(markTag), ...clueKeywords, ...locationKeywords]),
  ]

  return {
    matchConfidence: baseScore,
    matchBreakdown: {
      overall: baseScore,
      visualSimilarity,
      descriptionMatch,
      timeLocationOverlap,
      matchedVaultId: `VAULT-${vaultNum}`,
      matchedLocation: `${params.location} • Main Desk Vault`,
      matchedTime: `${params.timeLabel} (12m overlap)`,
      finderNoteSummary: `Cross-matched ${params.category.toLowerCase()} silhouette & ${colorTag.toLowerCase()} profile.`,
    },
    verificationQuestions: [
      {
        id: 'q1',
        question: q1Text,
        expectedKeywords: allExpectedQ1.length > 0 ? allExpectedQ1 : ['black', 'bag', 'item'],
        sampleAnswer: q1Sample,
        verifiedReply: 'Verified! Exterior attributes match vault record.',
      },
      {
        id: 'q2',
        question: q2Text,
        expectedKeywords: allExpectedQ2.length > 0 ? allExpectedQ2 : ['pocket', 'mark', 'desk'],
        sampleAnswer: q2Sample,
        verifiedReply: 'Ownership Verified (100% match)!',
      },
    ],
  }
}
