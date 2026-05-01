import { createContext, useContext, useEffect, useState } from 'react'

/**
 * ProfileContext — global health profile state.
 *
 * Persisted to localStorage so warnings stay personalized across sessions.
 * In production this lives server-side under PDPL-compliant encryption
 * (PRD §11.1). For now, localStorage is fine for the prototype.
 */

const STORAGE_KEY = 'ilma.profile.v1'
const AUTH_KEY = 'ilma.auth.v1'

const DEFAULT_PROFILE = {
  name: '',
  email: '',
  initial: '?',
  joinedAt: '',
  tier: 'Member',
  skinType: '',
  fitzpatrick: '',
  conditions: [],
  lifeStage: '',
  medications: [],
  allergies: [],
  recentScans: [],
}

const ProfileContext = createContext(null)

export function ProfileProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try { return !!localStorage.getItem(AUTH_KEY) } catch { return false }
  })

  const [profile, setProfile] = useState(() => {
    try {
      const auth = JSON.parse(localStorage.getItem(AUTH_KEY) || 'null')
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
      if (auth) return { ...DEFAULT_PROFILE, ...stored, name: auth.name, email: auth.email, initial: auth.initial }
    } catch (e) {}
    return DEFAULT_PROFILE
  })

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)) } catch {}
  }, [profile])

  const updateProfile = (patch) => setProfile((prev) => ({ ...prev, ...patch }))

  const toggleArrayValue = (field, value) => {
    setProfile((prev) => {
      const arr = prev[field] || []
      return {
        ...prev,
        [field]: arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value],
      }
    })
  }

  const addRecentScan = (productId) => {
    setProfile((prev) => {
      const filtered = (prev.recentScans || []).filter((id) => id !== productId)
      return { ...prev, recentScans: [productId, ...filtered].slice(0, 5) }
    })
  }

  const login = ({ name, email }) => {
    const initial = name.trim().charAt(0).toUpperCase()
    const joinedAt = new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
    const auth = { name: name.trim(), email: email.trim().toLowerCase(), initial }
    try { localStorage.setItem(AUTH_KEY, JSON.stringify(auth)) } catch {}
    setProfile((prev) => ({ ...prev, name: auth.name, email: auth.email, initial, joinedAt }))
    setIsAuthenticated(true)
  }

  const logout = () => {
    try {
      localStorage.removeItem(AUTH_KEY)
      localStorage.removeItem(STORAGE_KEY)
    } catch {}
    setProfile(DEFAULT_PROFILE)
    setIsAuthenticated(false)
  }

  return (
    <ProfileContext.Provider value={{ profile, isAuthenticated, updateProfile, toggleArrayValue, addRecentScan, login, logout }}>
      {children}
    </ProfileContext.Provider>
  )
}

export function useProfile() {
  const ctx = useContext(ProfileContext)
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>')
  return ctx
}
