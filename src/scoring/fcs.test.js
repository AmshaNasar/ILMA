/**
 * Lightweight, dependency-free test runner for the FCS engine.
 * Run with: node src/scoring/fcs.test.js
 *
 * In Phase 2, port to Vitest. For now this is fast feedback for the
 * core IP without adding test infrastructure to a prototype.
 */

import { computeFCS, scoreBand, aggregateBrandFCS } from './fcs.js'

const tests = []
const test = (name, fn) => tests.push({ name, fn })

const assert = (cond, msg) => {
  if (!cond) throw new Error(msg || 'Assertion failed')
}
const assertEq = (a, b, msg) => assert(a === b, `${msg || ''} — expected ${b}, got ${a}`)
const assertWithin = (val, lo, hi, msg) =>
  assert(val >= lo && val <= hi, `${msg || ''} — expected ${lo}–${hi}, got ${val}`)

// ── Score band thresholds ───────────────────────────────────────────────
test('scoreBand: green at 70+', () => assertEq(scoreBand(70), 'green'))
test('scoreBand: amber at 41-69', () => {
  assertEq(scoreBand(41), 'amber')
  assertEq(scoreBand(69), 'amber')
})
test('scoreBand: red below 41', () => assertEq(scoreBand(40), 'red'))

// ── A best-case product (should land in the green) ──────────────────────
test('Best-case product scores green', () => {
  const ideal = {
    clinicalTrial: { year: 2023, femalePct: 95, sexDisaggregated: true },
    fitzpatrickCovered: ['I', 'II', 'III', 'IV', 'V', 'VI'],
    hormonalContext: { cycle: true, pregnancy: true, menopause: true },
    ingredients: [{ name: 'Glycerin', flags: [] }],
    femaleSpecificADRs: [
      { name: 'Mild dryness', femaleRate: 5, maleRate: 4 },
    ],
    communityReports: { count: 2000, positiveRate: 0.9 },
  }
  const r = computeFCS(ideal)
  assertWithin(r.total, 90, 100, 'Best case should be ~95+')
  assertEq(r.band, 'green')
})

// ── A worst-case product (should land in the red) ───────────────────────
test('Worst-case product scores red', () => {
  const bad = {
    clinicalTrial: { year: 1985, femalePct: 8, sexDisaggregated: false },
    fitzpatrickCovered: [],
    hormonalContext: { cycle: false, pregnancy: false, menopause: false },
    ingredients: [
      { name: 'Methylparaben', flags: ['endocrine_disruptor'] },
      { name: 'Phthalate', flags: ['endocrine_disruptor'] },
    ],
    femaleSpecificADRs: [],
    communityReports: { count: 5, positiveRate: 0.2 },
  }
  const r = computeFCS(bad)
  assertWithin(r.total, 0, 40, 'Worst case should be ~30 or less')
  assertEq(r.band, 'red')
})

// ── Pre-1993 trial penalty ──────────────────────────────────────────────
test('Pre-1993 trial penalty fires on inclusion', () => {
  const old = {
    clinicalTrial: { year: 1985, femalePct: 50, sexDisaggregated: true },
    fitzpatrickCovered: [],
    hormonalContext: {},
    ingredients: [],
    femaleSpecificADRs: [],
    communityReports: { count: 0, positiveRate: 0 },
  }
  const r = computeFCS(old)
  // 25 (50% female) + 50 (disaggregated) - 10 (penalty) = 65
  assertEq(r.dimensions.inclusion.score, 65)
  // Penalty reason should be present
  const hasPenaltyReason = r.dimensions.inclusion.reasons.some(
    (x) => x.tone === 'red' && /1993/.test(x.text)
  )
  assert(hasPenaltyReason, 'Pre-1993 reason should appear')
})

// ── Diversity flags missing dark skin ───────────────────────────────────
test('Diversity flags missing Fitzpatrick V/VI', () => {
  const lightOnly = {
    clinicalTrial: { year: 2020, femalePct: 60, sexDisaggregated: true },
    fitzpatrickCovered: ['I', 'II', 'III'],
    hormonalContext: { cycle: true },
    ingredients: [],
    femaleSpecificADRs: [],
    communityReports: { count: 100, positiveRate: 0.7 },
  }
  const r = computeFCS(lightOnly)
  assertEq(r.dimensions.diversity.score, 50) // 3/6 covered
  const flag = r.dimensions.diversity.reasons.find((x) => x.tone === 'red')
  assert(flag, 'Should flag missing V/VI as red')
  assert(/V|VI/.test(flag.text), 'Reason should mention V or VI')
})

// ── Community count below significance threshold ────────────────────────
test('Community below significance threshold gets partial credit only', () => {
  const tinyCommunity = {
    clinicalTrial: { year: 2020, femalePct: 80, sexDisaggregated: true },
    fitzpatrickCovered: ['I', 'II', 'III', 'IV'],
    hormonalContext: { cycle: true },
    ingredients: [],
    femaleSpecificADRs: [],
    communityReports: { count: 25, positiveRate: 0.95 }, // high rate but tiny n
  }
  const r = computeFCS(tinyCommunity)
  // Below 50 reports → partial only, regardless of positive rate
  assert(r.dimensions.validation.score < 40, 'Should not exceed partial credit')
})

// ── Weights sum to 1.0 ──────────────────────────────────────────────────
test('Dimension weights sum to 1.0', () => {
  const dummy = {
    clinicalTrial: { year: 2020, femalePct: 50, sexDisaggregated: true },
    fitzpatrickCovered: [],
    hormonalContext: {},
    ingredients: [],
    femaleSpecificADRs: [],
    communityReports: { count: 0, positiveRate: 0 },
  }
  const r = computeFCS(dummy)
  const sum = Object.values(r.dimensions).reduce((s, d) => s + d.weight, 0)
  assertWithin(sum, 0.999, 1.001, 'Weights should sum to 1.0')
})

// ── Brand aggregation ───────────────────────────────────────────────────
test('aggregateBrandFCS computes mean across products', () => {
  const products = [
    {
      clinicalTrial: { year: 2023, femalePct: 90, sexDisaggregated: true },
      fitzpatrickCovered: ['I', 'II', 'III', 'IV', 'V', 'VI'],
      hormonalContext: { cycle: true, pregnancy: true, menopause: true },
      ingredients: [],
      femaleSpecificADRs: [{ name: 'X', femaleRate: 5 }],
      communityReports: { count: 200, positiveRate: 0.8 },
    },
    {
      clinicalTrial: { year: 1988, femalePct: 15, sexDisaggregated: false },
      fitzpatrickCovered: [],
      hormonalContext: {},
      ingredients: [{ name: 'Methylparaben', flags: ['endocrine_disruptor'] }],
      femaleSpecificADRs: [],
      communityReports: { count: 0, positiveRate: 0 },
    },
  ]
  const agg = aggregateBrandFCS(products)
  assert(agg, 'Aggregate should not be null')
  assertEq(agg.productCount, 2)
  assert(agg.total > 0 && agg.total < 100, 'Should be a valid score')
})

// ── Run ─────────────────────────────────────────────────────────────────
let pass = 0
let fail = 0
for (const t of tests) {
  try {
    t.fn()
    console.log(`✓ ${t.name}`)
    pass++
  } catch (e) {
    console.log(`✗ ${t.name}\n   ${e.message}`)
    fail++
  }
}
console.log(`\n${pass} passed, ${fail} failed.`)
process.exit(fail === 0 ? 0 : 1)
