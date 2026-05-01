import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProfile } from '../context/ProfileContext.jsx'

export default function Auth() {
  const navigate = useNavigate()
  const { login } = useProfile()
  const [tab, setTab] = useState('signin') // 'signin' | 'signup'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    const emailTrimmed = email.trim().toLowerCase()
    if (!emailTrimmed.includes('@')) {
      setError('Enter a valid email address.')
      return
    }

    if (tab === 'signup') {
      if (!name.trim()) { setError('Please enter your name.'); return }
      login({ name: name.trim(), email: emailTrimmed })
    } else {
      // Sign in — just need email (no real backend, use stored name or email prefix)
      const stored = (() => { try { return JSON.parse(localStorage.getItem('ilma.auth.v1')) } catch { return null } })()
      if (stored && stored.email === emailTrimmed) {
        login({ name: stored.name, email: emailTrimmed })
      } else {
        // First time on this device — use email prefix as name
        const guessName = emailTrimmed.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
        login({ name: guessName, email: emailTrimmed })
      }
    }

    navigate('/home', { replace: true })
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'linear-gradient(160deg, var(--maroon) 0%, #a0304a 55%, var(--pink) 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 24px',
      }}
    >
      {/* Logo */}
      <div style={{ textAlign: 'center', marginBottom: 36 }}>
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 42,
            fontWeight: 700,
            color: '#fff',
            letterSpacing: 2,
          }}
        >
          ILMA
        </div>
        <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 4 }}>
          Built for your biology
        </div>
      </div>

      {/* Card */}
      <div
        style={{
          background: '#fff',
          borderRadius: 20,
          padding: '28px 24px',
          width: '100%',
          maxWidth: 360,
          boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
        }}
      >
        {/* Tabs */}
        <div
          style={{
            display: 'flex',
            background: 'var(--light)',
            borderRadius: 10,
            padding: 3,
            marginBottom: 24,
          }}
        >
          {['signin', 'signup'].map((t) => (
            <button
              key={t}
              onClick={() => { setTab(t); setError('') }}
              style={{
                flex: 1,
                padding: '8px 0',
                borderRadius: 8,
                border: 'none',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                background: tab === t ? 'var(--maroon)' : 'transparent',
                color: tab === t ? '#fff' : 'var(--text-muted)',
                transition: 'all 0.2s',
              }}
            >
              {t === 'signin' ? 'Sign In' : 'Sign Up'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {tab === 'signup' && (
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
                Full Name
              </label>
              <input
                className="form-input"
                type="text"
                placeholder="Sara Al-Rashid"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            </div>
          )}

          <div>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
              Email Address
            </label>
            <input
              className="form-input"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          {error && (
            <div style={{ fontSize: 12, color: '#C0392B', background: '#fde8e8', borderRadius: 8, padding: '8px 12px' }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            style={{
              background: 'var(--maroon)',
              color: '#fff',
              border: 'none',
              borderRadius: 12,
              padding: '14px 0',
              fontSize: 15,
              fontWeight: 700,
              cursor: 'pointer',
              marginTop: 4,
              fontFamily: 'var(--font-display)',
            }}
          >
            {tab === 'signin' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div
          style={{
            marginTop: 16,
            fontSize: 11,
            color: 'var(--text-muted)',
            textAlign: 'center',
            lineHeight: 1.5,
          }}
        >
          Your data stays on your device.{' '}
          No password required for this demo.
        </div>
      </div>
    </div>
  )
}
