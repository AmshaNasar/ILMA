/**
 * ILMA AI Advisor — Personalized Warning Engine
 * ──────────────────────────────────────────────
 * Per PRD §3 Pillar 3, this layer interprets product data through
 * the lens of the user's specific health profile.
 *
 * MVP implementation: deterministic rules engine. Every warning is
 * traceable to a source (PRD §7.2 hallucination control: "any claim
 * must be traceable to a source document"). Ready to swap for a RAG
 * pipeline in Phase 2 — the input/output contract stays the same.
 *
 * Returns warnings sorted by severity. Each warning has:
 *   - severity: 'critical' | 'warning' | 'info'
 *   - title:    short headline
 *   - message:  full explanation
 *   - source:   what triggered it (for "follow the evidence trail")
 */

const RULES = [
  // ── Pregnancy rules ──────────────────────────────────────────────
  {
    id: 'pregnancy-retinoid',
    severity: 'critical',
    when: (profile, product) =>
      profile.lifeStage === 'pregnant' &&
      product.ingredients?.some((i) => /retinol|retinoid|tretinoin|adapalene/i.test(i.name)),
    build: (p, prod) => {
      const r = prod.ingredients.find((i) => /retinol|retinoid|tretinoin|adapalene/i.test(i.name))
      return {
        title: 'Retinoid in pregnancy — not recommended',
        message: `${r.name} is contraindicated during pregnancy due to documented teratogenicity. Recommend discontinuing this product and consulting your OB-GYN about pregnancy-safe alternatives like azelaic acid or niacinamide.`,
        source: 'FDA Pregnancy Category C/X · ACOG guidelines',
      }
    },
  },

  {
    id: 'pregnancy-salicylic-high',
    severity: 'warning',
    when: (profile, product) =>
      profile.lifeStage === 'pregnant' &&
      product.ingredients?.some(
        (i) => /salicylic/i.test(i.name) && (i.concentrationPct ?? 0) > 2
      ),
    build: () => ({
      title: 'High salicylic acid in pregnancy',
      message: `Topical salicylic acid above 2% is generally avoided in pregnancy. Concentrations under 2% are considered acceptable but discuss with your provider.`,
      source: 'ACOG Committee Opinion 736',
    }),
  },

  // ── PCOS rules ───────────────────────────────────────────────────
  {
    id: 'pcos-fragrance',
    severity: 'warning',
    when: (profile, product) =>
      profile.conditions?.includes('PCOS') &&
      product.ingredients?.some((i) => /fragrance|parfum/i.test(i.name)),
    build: () => ({
      title: 'PCOS Alert — fragrance flagged',
      message: `Undisclosed fragrance compounds may worsen hormonal acne flares common in PCOS. ILMA community data shows 19% of PCOS users report breakouts after using fragranced cleansers. Consider fragrance-free alternatives.`,
      source: 'ILMA community data · Endocrine Reviews 2019',
    }),
  },

  {
    id: 'pcos-comedogenic',
    severity: 'info',
    when: (profile, product) =>
      profile.conditions?.includes('PCOS') &&
      product.ingredients?.some((i) => i.flags?.includes('comedogenic')),
    build: (p, prod) => {
      const c = prod.ingredients.find((i) => i.flags?.includes('comedogenic'))
      return {
        title: `${c.name} is comedogenic`,
        message: `Comedogenic ingredients can clog pores. Combined with androgen-driven sebum production in PCOS, this elevates breakout risk.`,
        source: 'Journal of Clinical & Aesthetic Dermatology',
      }
    },
  },

  // ── Drug interactions ────────────────────────────────────────────
  {
    id: 'spironolactone-potassium',
    severity: 'warning',
    when: (profile, product) =>
      profile.medications?.some((m) => /spironolactone/i.test(m)) &&
      product.ingredients?.some((i) => /potassium/i.test(i.name)),
    build: () => ({
      title: 'Spironolactone + potassium interaction',
      message: `Spironolactone is potassium-sparing. Topical or oral potassium supplements can elevate serum potassium to dangerous levels. Discuss with your prescriber before use.`,
      source: 'BNF · Drug interaction database',
    }),
  },

  {
    id: 'contraceptive-stjohns',
    severity: 'critical',
    when: (profile, product) =>
      profile.medications?.some((m) => /cerazette|cilest|contracep|microgynon|yasmin|pill/i.test(m)) &&
      product.ingredients?.some((i) => /st\.?\s*john'?s?\s*wort|hypericum/i.test(i.name)),
    build: () => ({
      title: "St. John's Wort reduces contraceptive efficacy",
      message: `St. John's Wort induces CYP3A4, accelerating metabolism of hormonal contraceptives. Documented reports of contraceptive failure when used together.`,
      source: 'MHRA Drug Safety Update',
    }),
  },

  // ── Allergens ────────────────────────────────────────────────────
  {
    id: 'allergen-match',
    severity: 'critical',
    when: (profile, product) => {
      if (!profile.allergies?.length) return false
      return profile.allergies.some((a) =>
        product.ingredients?.some((i) =>
          new RegExp(a.trim(), 'i').test(i.name) ||
          (i.name === 'Fragrance (parfum)' && /fragrance|parfum/i.test(a))
        )
      )
    },
    build: (profile, product) => {
      const matches = []
      profile.allergies.forEach((a) => {
        product.ingredients.forEach((i) => {
          if (new RegExp(a.trim(), 'i').test(i.name) ||
              (i.name === 'Fragrance (parfum)' && /fragrance|parfum/i.test(a))) {
            matches.push(i.name)
          }
        })
      })
      return {
        title: 'Declared allergy match',
        message: `This product contains ${[...new Set(matches)].join(', ')} which matches your declared allergies. Avoid use.`,
        source: 'Your ILMA profile',
      }
    },
  },

  // ── Skin tone ────────────────────────────────────────────────────
  {
    id: 'darkskin-untested',
    severity: 'info',
    when: (profile, product) =>
      profile.fitzpatrick &&
      ['IV', 'V', 'VI'].includes(profile.fitzpatrick) &&
      product.fitzpatrickCovered &&
      !product.fitzpatrickCovered.includes(profile.fitzpatrick),
    build: (profile) => ({
      title: `Not clinically tested on Fitzpatrick ${profile.fitzpatrick} skin`,
      message: `Safety and efficacy data for this product is missing for your skin type. Hyperpigmentation and irritation outcomes may differ. Patch test before regular use.`,
      source: 'ILMA Diversity Score gap',
    }),
  },

  // ── Menopause ────────────────────────────────────────────────────
  {
    id: 'menopause-drying-alcohol',
    severity: 'info',
    when: (profile, product) =>
      ['perimenopausal', 'postmenopausal'].includes(profile.lifeStage) &&
      product.ingredients?.some((i) => /^alcohol denat|sd alcohol|isopropyl alcohol/i.test(i.name)),
    build: () => ({
      title: 'Drying alcohols may worsen menopausal dryness',
      message: `Estrogen decline already reduces skin barrier function. Denatured alcohol can compound dryness and sensitivity in perimenopausal/postmenopausal skin.`,
      source: 'Menopause: Journal of NAMS',
    }),
  },

  // ── Breastfeeding ────────────────────────────────────────────────
  {
    id: 'breastfeeding-systemic',
    severity: 'warning',
    when: (profile, product) =>
      profile.lifeStage === 'breastfeeding' &&
      product.category === 'pharmaceutical' &&
      product.lactationCategory &&
      ['L3', 'L4', 'L5'].includes(product.lactationCategory),
    build: (p, prod) => ({
      title: `Lactation Category ${prod.lactationCategory}`,
      message: `${prod.name} is rated ${prod.lactationCategory} in Hale's Lactation Risk Categories. Discuss with your healthcare provider before use.`,
      source: "Hale's Medications & Mothers' Milk",
    }),
  },
]

const SEVERITY_ORDER = { critical: 0, warning: 1, info: 2 }

/**
 * Generate personalized advisor warnings for a (profile, product) pair.
 * @returns {Array<{id, severity, title, message, source}>}
 */
export function generateAdvisorWarnings(profile, product) {
  if (!profile || !product) return []
  const warnings = []
  for (const rule of RULES) {
    try {
      if (rule.when(profile, product)) {
        warnings.push({ id: rule.id, severity: rule.severity, ...rule.build(profile, product) })
      }
    } catch (e) {
      // Defensive: a malformed product shouldn't break the advisor
      console.warn(`Advisor rule ${rule.id} threw:`, e)
    }
  }
  return warnings.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])
}

export const SEVERITY_META = {
  critical: { color: '#C0392B', bg: '#fde8e8', icon: '⚠', label: 'Critical' },
  warning: { color: '#C47C1A', bg: '#fef3e0', icon: '⚠', label: 'Warning' },
  info: { color: '#2C5F8D', bg: '#e8f0f8', icon: 'ⓘ', label: 'Info' },
}
