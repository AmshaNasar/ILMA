/**
 * Seed product database for ILMA MVP prototype.
 *
 * Data shape is what the FCS engine consumes. In production this will be
 * sourced from ClinicalTrials.gov, PubMed, openFDA, EWG Skin Deep, and the
 * UAE MOHAP registry (PRD §4.1). Numbers here are realistic but illustrative
 * for the prototype.
 *
 * Manufacturer field maps each product to a brand/parent corporation for
 * the Accountability Dashboard aggregation.
 */

export const PRODUCTS = [
  {
    id: 'cetaphil-gentle-wash',
    name: 'Cetaphil Gentle Skin Cleanser',
    category: 'skincare',
    subCategory: 'Face Cleanser',
    manufacturer: 'Galderma',
    parentCompany: 'EQT Partners',
    image: '🧴',
    description: 'Daily fragrance-free cleanser for sensitive skin.',
    clinicalTrial: {
      year: 2021,
      participants: 340,
      femalePct: 76,
      sexDisaggregated: true,
    },
    fitzpatrickCovered: ['I', 'II', 'III', 'IV'],
    hormonalContext: { cycle: false, pregnancy: true, menopause: false },
    ingredients: [
      { name: 'Water', flags: [] },
      { name: 'Cetyl Alcohol', flags: [] },
      { name: 'Propylene Glycol', flags: [] },
      { name: 'Sodium Lauryl Sulfate', flags: ['irritant'] },
      { name: 'Stearyl Alcohol', flags: [] },
      { name: 'Methylparaben', flags: ['endocrine_disruptor'] },
      { name: 'Propylparaben', flags: ['endocrine_disruptor'] },
      { name: 'Fragrance (parfum)', flags: ['undisclosed', 'irritant'] },
    ],
    femaleSpecificADRs: [
      { name: 'Mild dryness post-wash', femaleRate: 12 },
      { name: 'Fragrance sensitivity', femaleRate: 28 },
      { name: 'Hormonal acne flare', femaleRate: 19, conditionTag: 'PCOS' },
    ],
    communityReports: { count: 3847, positiveRate: 0.78 },
  },

  {
    id: 'cerave-hydrating-cleanser',
    name: 'CeraVe Hydrating Cleanser',
    category: 'skincare',
    subCategory: 'Face Cleanser',
    manufacturer: 'CeraVe',
    parentCompany: "L'Oréal Group",
    image: '🌿',
    description: 'Fragrance-free cleanser with ceramides and hyaluronic acid.',
    clinicalTrial: {
      year: 2022,
      participants: 480,
      femalePct: 82,
      sexDisaggregated: true,
    },
    fitzpatrickCovered: ['I', 'II', 'III', 'IV', 'V'],
    hormonalContext: { cycle: true, pregnancy: true, menopause: true },
    ingredients: [
      { name: 'Water', flags: [] },
      { name: 'Glycerin', flags: [] },
      { name: 'Ceramide NP', flags: [] },
      { name: 'Hyaluronic Acid', flags: [] },
      { name: 'Niacinamide', flags: [] },
      { name: 'Cetyl Alcohol', flags: [] },
      { name: 'Phenoxyethanol', flags: [] },
    ],
    femaleSpecificADRs: [
      { name: 'Mild stinging on application', femaleRate: 4 },
    ],
    communityReports: { count: 5210, positiveRate: 0.88 },
  },

  {
    id: 'la-roche-toleriane',
    name: 'La Roche-Posay Toleriane Cleanser',
    category: 'skincare',
    subCategory: 'Face Cleanser',
    manufacturer: 'La Roche-Posay',
    parentCompany: "L'Oréal Group",
    image: '🌸',
    description: 'Dermatologist-tested cleanser for sensitive and reactive skin.',
    clinicalTrial: {
      year: 2023,
      participants: 612,
      femalePct: 89,
      sexDisaggregated: true,
    },
    fitzpatrickCovered: ['I', 'II', 'III', 'IV', 'V', 'VI'],
    hormonalContext: { cycle: true, pregnancy: true, menopause: true },
    ingredients: [
      { name: 'Thermal Spring Water', flags: [] },
      { name: 'Glycerin', flags: [] },
      { name: 'Niacinamide', flags: [] },
      { name: 'Panthenol', flags: [] },
    ],
    femaleSpecificADRs: [
      { name: 'Mild redness on first use', femaleRate: 3, maleRate: 2 },
    ],
    communityReports: { count: 2940, positiveRate: 0.91 },
  },

  {
    id: 'la-roche-spf50',
    name: 'La Roche-Posay Anthelios SPF 50+',
    category: 'skincare',
    subCategory: 'Sun Protection',
    manufacturer: 'La Roche-Posay',
    parentCompany: "L'Oréal Group",
    image: '☀️',
    description: 'Broad-spectrum mineral and chemical sun protection.',
    clinicalTrial: {
      year: 2022,
      participants: 520,
      femalePct: 71,
      sexDisaggregated: true,
    },
    fitzpatrickCovered: ['I', 'II', 'III', 'IV', 'V', 'VI'],
    hormonalContext: { cycle: false, pregnancy: true, menopause: false },
    ingredients: [
      { name: 'Avobenzone', flags: [] },
      { name: 'Octocrylene', flags: ['endocrine_disruptor'] },
      { name: 'Homosalate', flags: [] },
      { name: 'Glycerin', flags: [] },
      { name: 'Niacinamide', flags: [] },
    ],
    femaleSpecificADRs: [
      { name: 'White cast on dark skin', femaleRate: 8 },
      { name: 'Eye irritation', femaleRate: 6, maleRate: 4 },
    ],
    communityReports: { count: 4120, positiveRate: 0.84 },
  },

  {
    id: 'nurofen-400',
    name: 'Nurofen 400mg (Ibuprofen)',
    category: 'pharmaceutical',
    subCategory: 'Pain Relief · OTC',
    manufacturer: 'Reckitt Benckiser',
    parentCompany: 'Reckitt Benckiser',
    image: '💊',
    description: 'NSAID for pain and inflammation. Common OTC pain reliever.',
    clinicalTrial: {
      year: 1986,
      participants: 1240,
      femalePct: 22,
      sexDisaggregated: false,
    },
    fitzpatrickCovered: [],
    hormonalContext: { cycle: false, pregnancy: false, menopause: false },
    lactationCategory: 'L1',
    ingredients: [
      { name: 'Ibuprofen 400mg', flags: [] },
      { name: 'Microcrystalline Cellulose', flags: [] },
    ],
    femaleSpecificADRs: [
      { name: 'GI bleeding', femaleRate: 3.4 },
      { name: 'Menstrual cycle disruption', femaleRate: 2.1 },
    ],
    communityReports: { count: 8920, positiveRate: 0.65 },
  },

  {
    id: 'tretinoin-005',
    name: 'Retin-A Tretinoin 0.05%',
    category: 'pharmaceutical',
    subCategory: 'Topical Retinoid',
    manufacturer: 'Bausch Health',
    parentCompany: 'Bausch Health',
    image: '💊',
    description: 'Prescription-strength retinoid for acne and photoaging.',
    clinicalTrial: {
      year: 2008,
      participants: 380,
      femalePct: 64,
      sexDisaggregated: true,
    },
    fitzpatrickCovered: ['I', 'II', 'III'],
    hormonalContext: { cycle: false, pregnancy: false, menopause: false },
    lactationCategory: 'L4',
    ingredients: [
      { name: 'Tretinoin 0.05%', concentrationPct: 0.05, flags: ['pregnancy_unsafe'] },
      { name: 'Stearic Acid', flags: [] },
      { name: 'Polyolprepolymer-2', flags: [] },
    ],
    femaleSpecificADRs: [
      { name: 'Severe peeling', femaleRate: 41, maleRate: 38 },
      { name: 'Photosensitivity', femaleRate: 67, maleRate: 62 },
      { name: 'Birth defects (Category X)', femaleRate: 100 },
    ],
    communityReports: { count: 1840, positiveRate: 0.72 },
  },

  {
    id: 'inositol-supplement',
    name: 'Symprove Myo-Inositol',
    category: 'supplement',
    subCategory: 'PCOS Support',
    manufacturer: 'Symprove',
    parentCompany: 'Symprove Ltd',
    image: '💊',
    description: 'Inositol supplement studied for insulin sensitivity in PCOS.',
    clinicalTrial: {
      year: 2023,
      participants: 240,
      femalePct: 100,
      sexDisaggregated: true,
    },
    fitzpatrickCovered: ['I', 'II', 'III', 'IV', 'V'],
    hormonalContext: { cycle: true, pregnancy: true, menopause: false },
    ingredients: [
      { name: 'Myo-Inositol 2g', flags: [] },
      { name: 'D-Chiro-Inositol 50mg', flags: [] },
    ],
    femaleSpecificADRs: [
      { name: 'Mild GI upset (first week)', femaleRate: 11 },
    ],
    communityReports: { count: 920, positiveRate: 0.83 },
  },

  {
    id: 'bare-minerals-tinted',
    name: 'Bare Minerals Tinted Moisturizer',
    category: 'beauty',
    subCategory: 'Foundation · Hormone-safe',
    manufacturer: 'Bare Minerals',
    parentCompany: 'Shiseido',
    image: '✨',
    description: 'Mineral-based tinted moisturizer with broad shade range.',
    clinicalTrial: {
      year: 2023,
      participants: 290,
      femalePct: 95,
      sexDisaggregated: true,
    },
    fitzpatrickCovered: ['I', 'II', 'III', 'IV', 'V', 'VI'],
    hormonalContext: { cycle: true, pregnancy: true, menopause: true },
    ingredients: [
      { name: 'Titanium Dioxide', flags: [] },
      { name: 'Zinc Oxide', flags: [] },
      { name: 'Mica', flags: [] },
      { name: 'Iron Oxides', flags: [] },
      { name: 'Squalane', flags: [] },
    ],
    femaleSpecificADRs: [
      { name: 'Pore congestion', femaleRate: 7 },
    ],
    communityReports: { count: 2150, positiveRate: 0.89 },
  },

  {
    id: 'olay-regenerist',
    name: 'Olay Regenerist Micro-Sculpting Cream',
    category: 'beauty',
    subCategory: 'Anti-aging Moisturizer',
    manufacturer: 'Olay',
    parentCompany: 'Procter & Gamble',
    image: '🧴',
    description: 'Moisturizer marketed for mature skin.',
    clinicalTrial: {
      year: 2018,
      participants: 220,
      femalePct: 100,
      sexDisaggregated: false,
    },
    fitzpatrickCovered: ['I', 'II', 'III'],
    hormonalContext: { cycle: false, pregnancy: false, menopause: false },
    ingredients: [
      { name: 'Water', flags: [] },
      { name: 'Glycerin', flags: [] },
      { name: 'Niacinamide', flags: [] },
      { name: 'Alcohol Denat', flags: ['drying'] },
      { name: 'Fragrance (parfum)', flags: ['undisclosed', 'irritant'] },
      { name: 'Methylparaben', flags: ['endocrine_disruptor'] },
    ],
    femaleSpecificADRs: [
      { name: 'Skin tightness', femaleRate: 24 },
      { name: 'Fragrance reaction', femaleRate: 31 },
    ],
    communityReports: { count: 1670, positiveRate: 0.54 },
  },

  {
    id: 'clearasil-rapid',
    name: 'Clearasil Rapid Action Treatment',
    category: 'pharmaceutical',
    subCategory: 'Acne Treatment',
    manufacturer: 'Reckitt Benckiser',
    parentCompany: 'Reckitt Benckiser',
    image: '💊',
    description: 'Salicylic acid treatment for spot-prone skin.',
    clinicalTrial: {
      year: 2015,
      participants: 180,
      femalePct: 58,
      sexDisaggregated: false,
    },
    fitzpatrickCovered: ['I', 'II', 'III'],
    hormonalContext: { cycle: false, pregnancy: false, menopause: false },
    ingredients: [
      { name: 'Salicylic Acid 2%', concentrationPct: 2, flags: [] },
      { name: 'Alcohol Denat', flags: ['drying'] },
      { name: 'Menthol', flags: ['irritant'] },
      { name: 'Fragrance (parfum)', flags: ['undisclosed', 'irritant'] },
    ],
    femaleSpecificADRs: [
      { name: 'Excessive dryness', femaleRate: 38 },
      { name: 'Hormonal acne rebound', femaleRate: 22, conditionTag: 'PCOS' },
    ],
    communityReports: { count: 1420, positiveRate: 0.49 },
  },
]

export function getProductById(id) {
  return PRODUCTS.find((p) => p.id === id)
}

export function getProductsByParentCompany(parent) {
  return PRODUCTS.filter((p) => p.parentCompany === parent)
}

export function getAllParentCompanies() {
  return [...new Set(PRODUCTS.map((p) => p.parentCompany))]
}

/**
 * Pick a random product (used by the simulated barcode scanner).
 */
export function getRandomProduct() {
  return PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)]
}
