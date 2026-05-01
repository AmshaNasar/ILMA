/**
 * Seed community posts. In production these come from authenticated
 * anonymous user submissions, weighted by profile match (PRD §3 Pillar 4).
 */

export const COMMUNITY_POSTS = [
  {
    id: 'p1',
    avatar: 'A*',
    author: 'Anonymous User',
    timeAgo: '2h ago',
    conditionTag: 'PCOS',
    isExpert: false,
    text: "Has anyone noticed their skin reacting differently to their usual moisturiser the week before their period? I've been tracking this for 3 months and the correlation is so clear. My dermatologist had no idea this was documented.",
    likes: 47,
    replies: 23,
  },
  {
    id: 'p2',
    avatar: 'Dr',
    author: 'Dr. Sarah Khoury',
    timeAgo: '4h ago',
    conditionTag: 'Verified',
    isExpert: true,
    expertRole: 'Dermatologist · DHA',
    text: "Great observation. The luteal phase progesterone spike does affect sebum and skin barrier function. We're now starting to see cycle-aware skincare studies — but they're rare. Track it in the ILMA app and the data feeds back into product validation scores.",
    likes: 89,
    replies: 12,
  },
  {
    id: 'p3',
    avatar: 'R*',
    author: 'Anonymous User',
    timeAgo: '6h ago',
    conditionTag: 'Eczema',
    isExpert: false,
    text: "Switched to fragrance-free everything after my diagnosis. The difference in inflammation has been notable. ILMA's scanner flagged the exact ingredients I needed to avoid — my GP had never mentioned any of this.",
    likes: 103,
    replies: 14,
  },
  {
    id: 'p4',
    avatar: 'M*',
    author: 'Anonymous User',
    timeAgo: '1d ago',
    conditionTag: 'Menopause',
    isExpert: false,
    text: "Finding this community post-menopause has been life changing. Nobody told me that all my skincare would stop working the same way. Does anyone have recommendations from an ILMA score of 80+ that are specifically tested in perimenopausal women?",
    likes: 167,
    replies: 38,
  },
  {
    id: 'p5',
    avatar: 'L*',
    author: 'Anonymous User',
    timeAgo: '2d ago',
    conditionTag: 'Pregnancy',
    isExpert: false,
    text: "Second trimester and trying to figure out what's actually safe vs marketing. The retinoid warnings on ILMA were so clear — wish I'd had this with my first pregnancy.",
    likes: 78,
    replies: 19,
  },
]
