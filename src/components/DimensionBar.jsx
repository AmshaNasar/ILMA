import { useEffect, useState } from 'react'

const fillForScore = (score) => {
  if (score >= 70) return 'linear-gradient(90deg,#2D7D58,#4DC78E)'
  if (score >= 41) return 'linear-gradient(90deg,#C47C1A,#F0B040)'
  return 'linear-gradient(90deg,#C0392B,#E74C3C)'
}

export default function DimensionBar({ label, score, animateDelay = 0 }) {
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => setWidth(score), 100 + animateDelay)
    return () => clearTimeout(t)
  }, [score, animateDelay])

  return (
    <div className="dim-row">
      <div className="dim-label">
        <span>{label}</span>
        <span>{score}</span>
      </div>
      <div className="dim-track">
        <div
          className="dim-fill"
          style={{
            width: `${width}%`,
            background: fillForScore(score),
          }}
        />
      </div>
    </div>
  )
}
