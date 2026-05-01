/**
 * Seed research crowdfunding campaigns (PRD §3 Pillar 5 / §8.1 Research Funding).
 */

export const RESEARCH_CAMPAIGNS = [
  {
    id: 'r1',
    category: 'Pharmacology',
    title: 'How hormonal contraceptives affect antihistamine metabolism in women aged 18–35',
    researcher: 'Dr. Layla Hassan, PhD Pharmacology',
    institution: 'American University of Sharjah',
    description:
      "Women on the pill metabolise common allergy medications differently — yet no large-scale study has examined this interaction. This research could change how antihistamines are dosed for 150M women globally.",
    raised: 45000,
    goal: 120000,
    backers: 23,
    daysLeft: 14,
    urgent: true,
  },
  {
    id: 'r2',
    category: 'Skincare · PCOS',
    title: 'Androgen-driven sebum production and topical retinoid efficacy in PCOS patients',
    researcher: 'Dr. Nour Abboud, MD Dermatology',
    institution: 'Dubai Health Authority',
    description:
      "Retinoids are standard acne treatment — but their efficacy in androgen-excess conditions like PCOS is virtually unstudied. This trial would enrol 200 women across the UAE and Jordan.",
    raised: 88000,
    goal: 200000,
    backers: 61,
    daysLeft: 42,
    urgent: false,
  },
  {
    id: 'r3',
    category: 'Mental Health',
    title: 'Premenstrual dysphoric disorder and SSRI response: closing the sex-disaggregated data gap',
    researcher: 'Prof. Salma Youssef, PhD Psychiatry',
    institution: 'Cairo University Medical School',
    description:
      'SSRIs for PMDD are prescribed based on trials where women were largely excluded during luteal phase. This study will generate the first cycle-aware efficacy data for three major SSRIs.',
    raised: 31000,
    goal: 160000,
    backers: 18,
    daysLeft: 56,
    urgent: false,
  },
  {
    id: 'r4',
    category: 'Hormonal Health',
    title: 'Endometriosis pain medication efficacy across menstrual cycle phases',
    researcher: 'Dr. Aisha Rahman, MD',
    institution: 'King Faisal Specialist Hospital',
    description:
      'Pain perception in endometriosis fluctuates with cycle phase. No major analgesic has been studied with cycle-aware dosing. This study aims to fill that gap.',
    raised: 124000,
    goal: 180000,
    backers: 89,
    daysLeft: 21,
    urgent: false,
  },
]
