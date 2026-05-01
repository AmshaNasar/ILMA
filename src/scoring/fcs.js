/**
 * ILMA Female-Centric Score (FCS) Engine
 * ─────────────────────────────────────────
 * Core IP. Computes a transparent 0–100 score across 5 dimensions
 * per the methodology in ILMA PRD v2.0 §3 Pillar 1 + §4.
 *
 * Dimensions and weights:
 *   1. Inclusion              25%  — % female trial participants + sex-disaggregated analysis
 *   2. Diversity              20%  — ethnic/skin-tone representation (Fitzpatrick coverage)
 *   3. Hormonal Relevance     20%  — menstrual cycle / pregnancy / menopause considered
 *   4. Side Effect Transparency 20% — female-specific ADRs documented & ranked by probability
 *   5. Real-World Validation  15%  — community reports corroborating clinical data
 *
 * Each dimension returns 0–100 along with a `reasons` trail so the UI
 * can show *why* a score is what it is (PRD §3 Pillar 1: "not just the score, but why").
 */

export const DIMENSIONS = {
  INCLUSION: { key: 'inclusion', label: 'Inclusion Score', weight: 0.25 },
  DIVERSITY: { key: 'diversity', label: 'Diversity Score', weight: 0.2 },
  HORMONAL: { key: 'hormonal', label: 'Hormonal Relevance', weight: 0.2 },
  TRANSPARENCY: { key: 'transparency', label: 'Side Effect Transparency', weight: 0.2 },
  VALIDATION: { key: 'validation', label: 'Real-World Validation', weight: 0.15 },
}

// ── Dimension scorers ────────────────────────────────────────────────────────

/**
 * Inclusion Score
 * 50% of points come from female trial participation rate.
 * 50% come from whether sex-disaggregated analysis was published.
 * If trial year < 1993 (pre-FDA mandate), apply a -10 penalty
 * because old approvals coast on male-default data (PRD §2.1).
 */
function scoreInclusion(p) {
  const reasons = []
  const trial = p.clinicalTrial || {}
  const femalePct = trial.femalePct ?? 0
  const sexDisag = trial.sexDisaggregated === true

  const participationPts = Math.min(50, femalePct * 0.5) // 100% female → 50pts; 50% → 25pts
  const disaggPts = sexDisag ? 50 : 0

  let score = participationPts + disaggPts

  if (trial.year && trial.year < 1993) {
    score = Math.max(0, score - 10)
    reasons.push({
      tone: 'red',
      text: `Approved pre-1993 — predates FDA female-inclusion mandate.`,
    })
  }

  if (femalePct >= 50) {
    reasons.push({ tone: 'green', text: `${femalePct}% female trial participants.` })
  } else if (femalePct >= 30) {
    reasons.push({ tone: 'amber', text: `${femalePct}% female participants — under-representative.` })
  } else if (femalePct > 0) {
    reasons.push({ tone: 'red', text: `Only ${femalePct}% of trial participants were female.` })
  } else {
    reasons.push({ tone: 'red', text: `No documented female trial inclusion.` })
  }

  if (sexDisag) {
    reasons.push({ tone: 'green', text: `Sex-disaggregated outcomes published.` })
  } else {
    reasons.push({ tone: 'amber', text: `No sex-disaggregated analysis available.` })
  }

  return { score: Math.round(score), reasons }
}

/**
 * Diversity Score
 * Based on Fitzpatrick skin-type coverage in trials/safety data.
 * Full coverage I–VI = 100. Each missing tier = -16.
 * Crucial for GCC market where majority skin is IV–VI (PRD §2.2).
 */
function scoreDiversity(p) {
  const reasons = []
  const covered = p.fitzpatrickCovered || [] // e.g. ['I','II','III']
  const allTypes = ['I', 'II', 'III', 'IV', 'V', 'VI']
  const missing = allTypes.filter((t) => !covered.includes(t))
  const coveragePct = (covered.length / 6) * 100

  let score = Math.round(coveragePct)

  if (covered.length === 6) {
    reasons.push({ tone: 'green', text: 'Tested across all Fitzpatrick skin types I–VI.' })
  } else if (missing.includes('V') || missing.includes('VI')) {
    reasons.push({
      tone: 'red',
      text: `Missing dark skin tones (Fitzpatrick ${missing.filter((t) => ['V', 'VI'].includes(t)).join(', ')}). Critical gap for GCC users.`,
    })
  } else {
    reasons.push({ tone: 'amber', text: `Limited Fitzpatrick coverage: missing ${missing.join(', ')}.` })
  }

  return { score, reasons }
}

/**
 * Hormonal Relevance
 * Did the study consider cycle phase / pregnancy / menopause?
 * Each life-stage considered = +25. Plus +25 for absence of known endocrine disruptors.
 */
function scoreHormonal(p) {
  const reasons = []
  const stages = p.hormonalContext || {} // { cycle, pregnancy, menopause }
  let score = 0

  if (stages.cycle) {
    score += 25
    reasons.push({ tone: 'green', text: 'Menstrual cycle phase considered in study.' })
  } else {
    reasons.push({ tone: 'amber', text: 'Menstrual cycle phase not factored in dosing/efficacy data.' })
  }

  if (stages.pregnancy) {
    score += 25
    reasons.push({ tone: 'green', text: 'Pregnancy safety data available.' })
  }

  if (stages.menopause) {
    score += 25
    reasons.push({ tone: 'green', text: 'Tested in perimenopausal / postmenopausal populations.' })
  }

  // Endocrine disruptor check — PRD §2.2
  const disruptors = (p.ingredients || [])
    .filter((i) => i.flags?.includes('endocrine_disruptor'))
    .map((i) => i.name)

  if (disruptors.length === 0) {
    score += 25
    reasons.push({ tone: 'green', text: 'No flagged endocrine-disrupting compounds.' })
  } else {
    reasons.push({
      tone: 'red',
      text: `Contains endocrine-disrupting ingredients: ${disruptors.join(', ')}.`,
    })
  }

  return { score: Math.min(100, score), reasons }
}

/**
 * Side Effect Transparency
 * Are female-specific ADRs documented and ranked by probability (not alphabetically)?
 * Rewards clear documentation + sex-comparison data.
 */
function scoreTransparency(p) {
  const reasons = []
  const adrs = p.femaleSpecificADRs || []
  let score = 0

  if (adrs.length === 0) {
    reasons.push({ tone: 'red', text: 'No female-specific adverse reactions documented.' })
    return { score: 20, reasons } // not zero — could just be a benign product
  }

  score += 40 // documented at all
  reasons.push({ tone: 'green', text: `${adrs.length} female-specific reactions documented.` })

  const allHavePct = adrs.every((a) => typeof a.femaleRate === 'number')
  if (allHavePct) {
    score += 30
    reasons.push({ tone: 'green', text: 'All ADRs include female-specific incidence rates.' })
  }

  const hasSexComparison = adrs.some((a) => typeof a.maleRate === 'number')
  if (hasSexComparison) {
    score += 30
    reasons.push({ tone: 'green', text: 'Side-by-side male vs female ADR comparison available.' })
  } else {
    reasons.push({ tone: 'amber', text: 'No male-vs-female ADR comparison published.' })
  }

  return { score: Math.min(100, score), reasons }
}

/**
 * Real-World Validation
 * Community reports from ILMA users that corroborate (or challenge) clinical data.
 * Weighted by sample size and positive-rate. Statistical significance threshold = 50 reports.
 */
function scoreValidation(p) {
  const reasons = []
  const community = p.communityReports || { count: 0, positiveRate: 0 }
  const { count, positiveRate } = community

  if (count < 50) {
    reasons.push({
      tone: 'amber',
      text: `Only ${count} community reports — below significance threshold.`,
    })
    return { score: Math.round((count / 50) * 40), reasons } // partial credit
  }

  // Significance reached — score scales with positive rate
  const score = Math.round(40 + positiveRate * 60)
  reasons.push({
    tone: positiveRate >= 0.7 ? 'green' : positiveRate >= 0.4 ? 'amber' : 'red',
    text: `${count.toLocaleString()} women report this product. ${Math.round(positiveRate * 100)}% positive.`,
  })

  return { score, reasons }
}

// ── Composite ────────────────────────────────────────────────────────────────

/**
 * Compute the full FCS for a product.
 * @returns {{ total, band, dimensions: {[key]: { score, reasons, weight, label }} }}
 */
export function computeFCS(product) {
  const dims = {
    inclusion: { ...scoreInclusion(product), ...DIMENSIONS.INCLUSION },
    diversity: { ...scoreDiversity(product), ...DIMENSIONS.DIVERSITY },
    hormonal: { ...scoreHormonal(product), ...DIMENSIONS.HORMONAL },
    transparency: { ...scoreTransparency(product), ...DIMENSIONS.TRANSPARENCY },
    validation: { ...scoreValidation(product), ...DIMENSIONS.VALIDATION },
  }

  const total = Math.round(
    Object.values(dims).reduce((sum, d) => sum + d.score * d.weight, 0)
  )

  return { total, band: scoreBand(total), dimensions: dims }
}

/**
 * PRD §3 Pillar 1: red 0-40, amber 41-69, green 70-100.
 */
export function scoreBand(score) {
  if (score >= 70) return 'green'
  if (score >= 41) return 'amber'
  return 'red'
}

export function bandLabel(band) {
  return { green: 'Excellent', amber: 'Moderate', red: 'Low' }[band] || ''
}

export function bandColor(band) {
  return { green: '#2D7D58', amber: '#C47C1A', red: '#C0392B' }[band] || '#999'
}

/**
 * Aggregate FCS across a brand's product portfolio (for Accountability Dashboard).
 * Returns weighted average + dimension breakdown.
 */
export function aggregateBrandFCS(products) {
  if (!products.length) return null
  const all = products.map((p) => computeFCS(p))

  const total = Math.round(all.reduce((s, r) => s + r.total, 0) / all.length)

  const dimensions = {}
  Object.keys(DIMENSIONS).forEach((K) => {
    const key = DIMENSIONS[K].key
    dimensions[key] = {
      score: Math.round(all.reduce((s, r) => s + r.dimensions[key].score, 0) / all.length),
      label: DIMENSIONS[K].label,
    }
  })

  return { total, band: scoreBand(total), dimensions, productCount: products.length }
}
