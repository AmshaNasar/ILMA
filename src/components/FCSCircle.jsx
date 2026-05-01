import { useEffect, useState } from 'react'
import { bandColor } from '../scoring/fcs.js'

/**
 * Animated circular FCS gauge.
 * On mount, animates from 0 to the actual score value over ~1.2s.
 * Scaled colors: green (>=70), amber (41-69), red (0-40).
 */
export default function FCSCircle({ score, band, size = 120, stroke = 8, onLight = false, label = 'FCS Score' }) {
  const [displayScore, setDisplayScore] = useState(0)
  const radius = (size - stroke) / 2 - 4
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (displayScore / 100) * circumference
  const color = bandColor(band)

  useEffect(() => {
    // Animate count + arc
    const duration = 1200
    const start = performance.now()
    let raf
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplayScore(Math.round(score * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [score])

  const trackColor = onLight ? '#f0e0e5' : 'rgba(255,255,255,0.15)'

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.05s linear' }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: size * 0.27,
            fontWeight: 700,
            color: color,
            lineHeight: 1,
          }}
        >
          {displayScore}
        </div>
        <div
          style={{
            fontSize: 9,
            color: onLight ? 'var(--text-muted)' : 'rgba(255,255,255,0.7)',
            textTransform: 'uppercase',
            letterSpacing: 1,
            marginTop: 4,
          }}
        >
          {label}
        </div>
      </div>
    </div>
  )
}
