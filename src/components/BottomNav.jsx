import { NavLink } from 'react-router-dom'

const NavIcon = ({ children }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    {children}
  </svg>
)

const TABS = [
  {
    to: '/home',
    label: 'Home',
    icon: (
      <NavIcon>
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </NavIcon>
    ),
  },
  {
    to: '/scanner',
    label: 'Scan',
    icon: (
      <NavIcon>
        <rect x="2" y="2" width="20" height="20" rx="4" />
        <path d="M7 10h10M7 14h10" />
      </NavIcon>
    ),
  },
  {
    to: '/community',
    label: 'Community',
    icon: (
      <NavIcon>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </NavIcon>
    ),
  },
  {
    to: '/research',
    label: 'Research',
    icon: (
      <NavIcon>
        <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18" />
      </NavIcon>
    ),
  },
  {
    to: '/dashboard',
    label: 'Brands',
    icon: (
      <NavIcon>
        <rect x="3" y="3" width="7" height="7" />
        <rect x="14" y="3" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
        <rect x="3" y="14" width="7" height="7" />
      </NavIcon>
    ),
  },
  {
    to: '/profile',
    label: 'Profile',
    icon: (
      <NavIcon>
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </NavIcon>
    ),
  },
]

export default function BottomNav() {
  return (
    <nav className="nav">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) => 'nav-btn' + (isActive ? ' active' : '')}
        >
          {tab.icon}
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
