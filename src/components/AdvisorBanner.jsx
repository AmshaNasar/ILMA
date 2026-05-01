import { SEVERITY_META } from '../advisor/rules.js'

export default function AdvisorBanner({ warning }) {
  const meta = SEVERITY_META[warning.severity]
  return (
    <div className={`ai-banner ai-banner-${warning.severity}`}>
      <span className="ai-banner-icon">{meta.icon}</span>
      <div className="ai-banner-content">
        <div className="ai-banner-title">{warning.title}</div>
        <div>{warning.message}</div>
        <div className="ai-banner-source">Source: {warning.source}</div>
      </div>
    </div>
  )
}
