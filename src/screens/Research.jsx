import { useState } from 'react'
import { RESEARCH_CAMPAIGNS } from '../data/research.js'

const CATEGORIES = ['All', 'Hormonal Health', 'Skincare', 'Pharmacology', 'Mental Health', 'Oncology']

export default function Research() {
  const [mode, setMode] = useState('fund')
  const [filter, setFilter] = useState('All')
  const [donating, setDonating] = useState(null) // research id
  const [amount, setAmount] = useState(null)
  const [customAmount, setCustomAmount] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const filtered = RESEARCH_CAMPAIGNS.filter((c) => {
    if (filter === 'All') return true
    return c.category.toLowerCase().includes(filter.toLowerCase())
  })

  const openDonate = (campaign) => {
    setDonating(campaign)
    setAmount(null)
    setCustomAmount('')
  }

  const closeDonate = () => setDonating(null)

  const confirmDonation = () => {
    setDonating(null)
    setConfirmed(true)
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
      }}
      className="fade-in"
    >
      <div
        style={{
          background: 'linear-gradient(135deg, var(--maroon), var(--maroon-light))',
          padding: '52px 20px 20px',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 26,
            fontWeight: 700,
            color: '#fff',
            marginBottom: 4,
            lineHeight: 1.15,
          }}
        >
          Fund the science
          <br />
          women deserve
        </div>
        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>
          Every dirham funds data that was never collected.
        </div>
      </div>

      <div className="toggle-wrap" style={{ margin: '14px 16px 0' }}>
        <button
          className={'toggle-btn' + (mode === 'fund' ? ' active' : '')}
          onClick={() => setMode('fund')}
        >
          Fund Research
        </button>
        <button
          className={'toggle-btn' + (mode === 'submit' ? ' active' : '')}
          onClick={() => setMode('submit')}
        >
          Submit Proposal
        </button>
      </div>

      {mode === 'fund' ? (
        <>
          <div className="filter-tabs" style={{ marginTop: 10 }}>
            {CATEGORIES.map((c) => (
              <div
                key={c}
                className={'filter-tab' + (filter === c ? ' active' : '')}
                onClick={() => setFilter(c)}
              >
                {c}
              </div>
            ))}
          </div>

          <div
            className="scroll-area"
            style={{ flex: 1, padding: '0 16px 100px', overflowY: 'auto' }}
          >
            {filtered.map((campaign) => {
              const pct = Math.round((campaign.raised / campaign.goal) * 100)
              return (
                <div key={campaign.id} className="research-card">
                  {campaign.urgent && (
                    <div className="urgent-badge">⚡ Urgent — {campaign.daysLeft}d</div>
                  )}
                  <div
                    style={{
                      fontSize: 10,
                      color: 'var(--pink)',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: 1,
                      marginBottom: 6,
                    }}
                  >
                    {campaign.category}
                  </div>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 15,
                      color: 'var(--text-dark)',
                      lineHeight: 1.4,
                      marginBottom: 4,
                      paddingRight: campaign.urgent ? 80 : 0,
                    }}
                  >
                    {campaign.title}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
                    {campaign.researcher} · {campaign.institution}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--text-dark)', lineHeight: 1.5 }}>
                    {campaign.description}
                  </div>

                  <div style={{ marginTop: 12 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        marginBottom: 4,
                      }}
                    >
                      <span style={{ fontWeight: 600, color: 'var(--maroon)' }}>
                        AED {campaign.raised.toLocaleString()} raised
                      </span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        Goal: AED {campaign.goal.toLocaleString()}
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                      {campaign.backers} backers · {pct}% funded
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    <button
                      className="fund-btn"
                      style={{ flex: 2 }}
                      onClick={() => openDonate(campaign)}
                    >
                      Fund This
                    </button>
                    <button className="btn-secondary" style={{ flex: 1 }}>
                      Share
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      ) : (
        <div
          className="scroll-area"
          style={{ flex: 1, padding: '14px 16px 100px', overflowY: 'auto' }}
        >
          <div className="card">
            <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--maroon)', marginBottom: 4 }}>
              Submit a Research Proposal
            </div>
            <div
              style={{
                fontSize: 12,
                color: 'var(--text-muted)',
                marginBottom: 16,
                lineHeight: 1.5,
              }}
            >
              ILMA's scientific advisory board reviews proposals that close gender data gaps in
              health and beauty research. Approved studies go live to the donor network.
            </div>

            <div className="form-group">
              <label className="form-label">Research Title</label>
              <input className="form-input" placeholder="A clear, specific title" />
            </div>
            <div className="form-group">
              <label className="form-label">Why have women been excluded from this area?</label>
              <textarea
                className="form-input"
                rows="3"
                placeholder="Describe the historical exclusion or under-representation"
                style={{ resize: 'none', fontFamily: 'var(--font-body)' }}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Funding Goal (AED)</label>
              <input className="form-input" type="number" placeholder="e.g. 120000" />
            </div>
            <div className="form-group">
              <label className="form-label">Timeline</label>
              <input className="form-input" placeholder="e.g. 18 months" />
            </div>
            <div className="form-group">
              <label className="form-label">Institution + Credentials</label>
              <input
                className="form-input"
                placeholder="e.g. Dr. Jane Smith, PhD, University of Dubai"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Supporting Document</label>
              <button
                style={{
                  width: '100%',
                  padding: 12,
                  background: 'var(--light)',
                  border: '1.5px dashed var(--pink)',
                  borderRadius: 10,
                  color: 'var(--maroon)',
                  fontWeight: 500,
                  fontSize: 13,
                }}
              >
                📎 Upload PDF or Study Protocol
              </button>
            </div>

            <button className="btn-primary" onClick={() => setSubmitted(true)}>
              Submit for Review
            </button>
            <div
              style={{
                fontSize: 11,
                color: 'var(--text-muted)',
                textAlign: 'center',
                marginTop: 10,
              }}
            >
              ILMA's scientific advisory board will respond within 14 days.
            </div>
          </div>
        </div>
      )}

      {/* Donate modal */}
      {donating && (
        <div className="modal-overlay" onClick={closeDonate}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="modal-handle" />
            <div className="modal-title">Fund {donating.researcher.split(',')[0]}'s Research</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>
              Select your contribution amount
            </div>
            <div style={{ fontSize: 11, color: 'var(--pink)', marginBottom: 4 }}>
              🔒 Secure · UAE regulated · Tax-deductible
            </div>
            <div className="amount-grid">
              {['50', '100', '500', 'custom'].map((a) => (
                <div
                  key={a}
                  className={'amount-btn' + (amount === a ? ' selected' : '')}
                  onClick={() => setAmount(a)}
                >
                  {a === 'custom' ? 'Custom' : `AED ${a}`}
                </div>
              ))}
            </div>
            {amount === 'custom' && (
              <input
                className="form-input"
                type="number"
                placeholder="Enter custom amount (AED)"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                style={{ marginBottom: 12 }}
              />
            )}
            <div
              style={{
                background: 'var(--light)',
                borderRadius: 10,
                padding: '10px 14px',
                marginBottom: 14,
                fontSize: 12,
                color: 'var(--text-mid)',
                lineHeight: 1.5,
              }}
            >
              Your funding directly enables data collection for a study that could change how
              medications are dosed for millions of women.
            </div>
            <button className="btn-primary" onClick={confirmDonation}>
              Confirm Contribution →
            </button>
          </div>
        </div>
      )}

      {/* Confirmation */}
      {confirmed && (
        <div className="modal-overlay" onClick={() => setConfirmed(false)}>
          <div
            className="modal-sheet"
            style={{ textAlign: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: 64,
                height: 64,
                background: '#e0f4ec',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                fontSize: 28,
              }}
            >
              ✓
            </div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 26,
                fontWeight: 700,
                color: 'var(--green)',
                marginBottom: 8,
              }}
            >
              Funded. Thank you.
            </div>
            <div
              style={{
                fontSize: 14,
                color: 'var(--text-mid)',
                lineHeight: 1.6,
                marginBottom: 20,
              }}
            >
              You've contributed to closing the gender data gap in medicine. The researcher will
              be notified and you'll receive updates as the study progresses.
            </div>
            <button
              className="btn-primary"
              style={{ background: 'linear-gradient(135deg, var(--green), #3DAA74)' }}
              onClick={() => setConfirmed(false)}
            >
              Back to Research
            </button>
          </div>
        </div>
      )}

      {/* Submit confirmation */}
      {submitted && (
        <div className="modal-overlay" onClick={() => setSubmitted(false)}>
          <div
            className="modal-sheet"
            style={{ textAlign: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: 64,
                height: 64,
                background: 'var(--blush)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
                fontSize: 28,
              }}
            >
              📋
            </div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 24,
                fontWeight: 700,
                color: 'var(--maroon)',
                marginBottom: 8,
              }}
            >
              Proposal received.
            </div>
            <div
              style={{
                fontSize: 13,
                color: 'var(--text-mid)',
                lineHeight: 1.6,
                marginBottom: 20,
              }}
            >
              Your proposal is under review. ILMA's scientific advisory board will respond within
              14 days. Approved proposals go live to ILMA's community and donor network
              immediately.
            </div>
            <button className="btn-primary" onClick={() => setSubmitted(false)}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
