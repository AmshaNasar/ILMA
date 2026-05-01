import { useNavigate } from 'react-router-dom'
import { useRef, useState } from 'react'
import { useProfile } from '../context/ProfileContext.jsx'
import BackButton from '../components/BackButton.jsx'
import { analyzeProductImage } from '../api.js'

const STEPS = [
  'Reading label…',
  'Extracting ingredients…',
  'Retrieving research data…',
  'Classifying ingredients…',
  'Personalising for your profile…',
]

export default function Scanner() {
  const navigate = useNavigate()
  const { profile, addRecentScan } = useProfile()
  const cameraInputRef = useRef(null)
  const galleryInputRef = useRef(null)

  const [phase, setPhase] = useState('idle') // idle | uploading | error
  const [stepIdx, setStepIdx] = useState(0)
  const [errorMsg, setErrorMsg] = useState('')

  const triggerCamera  = () => cameraInputRef.current?.click()
  const triggerGallery = () => galleryInputRef.current?.click()

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = '' // reset so the same file can be re-selected

    setPhase('uploading')
    setStepIdx(0)
    setErrorMsg('')

    // Animate step messages while the API call runs
    const stepTimer = setInterval(() => {
      setStepIdx((prev) => Math.min(prev + 1, STEPS.length - 1))
    }, 1200)

    try {
      const result = await analyzeProductImage(file, profile)
      clearInterval(stepTimer)

      // Navigate to a special scan-result route, passing data via router state
      navigate('/result/scan', { state: { scanResult: result } })
    } catch (err) {
      clearInterval(stepTimer)
      setPhase('error')
      setErrorMsg(err.message ?? 'Something went wrong. Please try again.')
    }
  }

  const busy = phase === 'uploading'

  return (
    <div className="scanner-screen fade-in">
      {/* Camera input — opens rear camera on mobile */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
      {/* Gallery input — file picker / photo library */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <div style={{ position: 'absolute', top: 52, left: 20 }}>
        <BackButton />
      </div>

      <div
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: 22,
          color: '#fff',
          fontWeight: 600,
        }}
      >
        Scan Product
      </div>

      <div className="scanner-frame">
        <div
          className="scanner-corner"
          style={{
            top: -2, left: -2,
            borderTopWidth: 4, borderLeftWidth: 4,
            borderRight: 'none', borderBottom: 'none',
            borderRadius: '4px 0 0 0',
          }}
        />
        <div
          className="scanner-corner"
          style={{
            top: -2, right: -2,
            borderTopWidth: 4, borderRightWidth: 4,
            borderLeft: 'none', borderBottom: 'none',
            borderRadius: '0 4px 0 0',
          }}
        />
        <div
          className="scanner-corner"
          style={{
            bottom: -2, left: -2,
            borderBottomWidth: 4, borderLeftWidth: 4,
            borderRight: 'none', borderTop: 'none',
            borderRadius: '0 0 0 4px',
          }}
        />
        <div
          className="scanner-corner"
          style={{
            bottom: -2, right: -2,
            borderBottomWidth: 4, borderRightWidth: 4,
            borderLeft: 'none', borderTop: 'none',
            borderRadius: '0 0 4px 0',
          }}
        />

        {busy ? (
          <div style={{ textAlign: 'center', padding: '0 16px' }}>
            <div className="scan-spinner" />
            <div
              style={{
                fontSize: 12,
                color: 'rgba(242,208,216,0.85)',
                marginTop: 12,
                lineHeight: 1.5,
                minHeight: 18,
                transition: 'opacity 0.4s',
              }}
            >
              {STEPS[stepIdx]}
            </div>
          </div>
        ) : (
          <>
            <div className="scanner-line" />
            <svg
              width="60"
              height="60"
              viewBox="0 0 24 24"
              fill="none"
              stroke="rgba(242,208,216,0.4)"
              strokeWidth="1.2"
            >
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" />
              <path d="M12 8v4l3 3" />
            </svg>
          </>
        )}
      </div>

      {phase === 'error' ? (
        <div
          style={{
            background: 'rgba(192,57,43,0.2)',
            border: '1px solid rgba(192,57,43,0.5)',
            borderRadius: 12,
            padding: '12px 18px',
            maxWidth: 280,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 13, color: '#ffa0a0', marginBottom: 8 }}>
            {errorMsg}
          </div>
          <button
            onClick={() => setPhase('idle')}
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              color: '#fff',
              padding: '8px 20px',
              borderRadius: 20,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      ) : (
        <div
          style={{
            fontSize: 13,
            color: 'rgba(255,255,255,0.5)',
            textAlign: 'center',
            maxWidth: 220,
          }}
        >
          {busy
            ? 'Analysing your product…'
            : 'Point camera at the ingredients label'}
        </div>
      )}

      <button
        onClick={triggerCamera}
        className="btn-pill"
        disabled={busy}
      >
        {busy ? 'Analysing…' : 'Scan with Camera'}
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ height: 1, width: 60, background: 'rgba(255,255,255,0.15)' }} />
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>or</span>
        <div style={{ height: 1, width: 60, background: 'rgba(255,255,255,0.15)' }} />
      </div>

      <button
        onClick={triggerGallery}
        disabled={busy}
        style={{
          background: 'rgba(255,255,255,0.08)',
          border: '1px solid rgba(255,255,255,0.15)',
          color: busy ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.7)',
          padding: '12px 32px',
          borderRadius: 50,
          fontSize: 14,
          cursor: busy ? 'not-allowed' : 'pointer',
        }}
      >
        Upload from Gallery
      </button>
    </div>
  )
}
