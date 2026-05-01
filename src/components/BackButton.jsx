import { useNavigate } from 'react-router-dom'

export default function BackButton({ onLight = false, fallback = '/home' }) {
  const navigate = useNavigate()
  return (
    <button
      onClick={() => {
        if (window.history.length > 1) navigate(-1)
        else navigate(fallback)
      }}
      className="back-btn"
      style={{ background: onLight ? 'var(--blush)' : 'rgba(255,255,255,0.15)' }}
      aria-label="Back"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={onLight ? '#7D2A3C' : 'white'} strokeWidth="2">
        <path d="M19 12H5M12 5l-7 7 7 7" />
      </svg>
    </button>
  )
}
