import { bandColor, bandLabel } from '../scoring/fcs.js'

const BAND_BG = {
  green: '#eaf6f0',
  amber: '#fef3e0',
  red: '#fde8e8',
}

export default function FCSBadgeMini({ score, band }) {
  const color = bandColor(band)
  return (
    <div className="fcs-badge-mini" style={{ background: BAND_BG[band] }}>
      <span className="num" style={{ color }}>
        {score}
      </span>
      <span className="lbl" style={{ color }}>
        {bandLabel(band)}
      </span>
    </div>
  )
}
