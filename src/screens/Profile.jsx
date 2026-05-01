import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProfile } from '../context/ProfileContext.jsx'
import BackButton from '../components/BackButton.jsx'

const SKIN_TYPES = ['Combination', 'Oily', 'Dry', 'Sensitive']
const FITZ_TYPES = ['I', 'II', 'III', 'IV', 'V', 'VI']
const CONDITIONS = ['PCOS', 'Eczema', 'Endometriosis', 'Rosacea', 'Acne', 'Thyroid']
const LIFE_STAGES = [
  { id: 'menstruating', label: 'Menstruating' },
  { id: 'pregnant', label: 'Pregnant' },
  { id: 'breastfeeding', label: 'Breastfeeding' },
  { id: 'perimenopausal', label: 'Perimenopausal' },
  { id: 'postmenopausal', label: 'Postmenopausal' },
]

export default function Profile() {
  const navigate = useNavigate()
  const { profile, updateProfile, toggleArrayValue, logout } = useProfile()
  const [meds, setMeds] = useState(profile.medications.join(', '))
  const [allergies, setAllergies] = useState(profile.allergies.join(', '))
  const [saved, setSaved] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/auth', { replace: true })
  }

  const handleSave = () => {
    updateProfile({
      medications: meds.split(',').map((s) => s.trim()).filter(Boolean),
      allergies: allergies.split(',').map((s) => s.trim()).filter(Boolean),
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 1800)
  }

  return (
    <div className="scroll-area fade-in" style={{ paddingBottom: 100 }}>
      <div
        style={{
          background: 'linear-gradient(160deg, var(--maroon), var(--pink))',
          padding: '52px 20px 28px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            justifyContent: 'flex-start',
            marginBottom: 16,
          }}
        >
          <BackButton />
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: '#fff', fontWeight: 600 }}>
            Health Profile
          </div>
        </div>
        <div className="profile-avatar-lg" style={{ margin: '0 auto 10px' }}>
          {profile.initial}
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, color: '#fff', fontWeight: 600 }}>
          {profile.name}
        </div>
        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
          {profile.tier} · Joined {profile.joinedAt}
        </div>
      </div>

      <div style={{ padding: 16 }}>
        <div className="card">
          <div className="form-group">
            <label className="form-label">Skin Type</label>
            <div className="chip-select">
              {SKIN_TYPES.map((t) => (
                <div
                  key={t}
                  className={'chip' + (profile.skinType === t ? ' selected' : '')}
                  onClick={() => updateProfile({ skinType: t })}
                >
                  {t}
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Fitzpatrick Skin Tone</label>
            <div className="chip-select">
              {FITZ_TYPES.map((t) => (
                <div
                  key={t}
                  className={'chip' + (profile.fitzpatrick === t ? ' selected' : '')}
                  onClick={() => updateProfile({ fitzpatrick: t })}
                >
                  Type {t}
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Diagnosed Conditions</label>
            <div className="chip-select">
              {CONDITIONS.map((c) => (
                <div
                  key={c}
                  className={'chip' + (profile.conditions?.includes(c) ? ' selected' : '')}
                  onClick={() => toggleArrayValue('conditions', c)}
                >
                  {c}
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Life Stage</label>
            <div className="chip-select">
              {LIFE_STAGES.map((s) => (
                <div
                  key={s.id}
                  className={'chip' + (profile.lifeStage === s.id ? ' selected' : '')}
                  onClick={() => updateProfile({ lifeStage: s.id })}
                >
                  {s.label}
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Current Medications</label>
            <input
              className="form-input"
              type="text"
              value={meds}
              onChange={(e) => setMeds(e.target.value)}
              placeholder="Comma-separated, e.g. Spironolactone 50mg, Cerazette"
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Known Allergies</label>
            <input
              className="form-input"
              type="text"
              value={allergies}
              onChange={(e) => setAllergies(e.target.value)}
              placeholder="Comma-separated, e.g. Fragrance, Lanolin"
            />
          </div>
        </div>

        <button className="btn-primary" onClick={handleSave}>
          {saved ? '✓ Profile Saved' : 'Save Profile'}
        </button>

        <button
          onClick={handleLogout}
          style={{
            width: '100%',
            marginTop: 10,
            padding: '13px 0',
            borderRadius: 12,
            border: '1.5px solid #e0b0b8',
            background: 'transparent',
            color: 'var(--maroon)',
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Sign Out
        </button>

        <div
          style={{
            marginTop: 14,
            fontSize: 11,
            color: 'var(--text-muted)',
            textAlign: 'center',
            lineHeight: 1.5,
          }}
        >
          Your profile is stored locally on this device.
          <br />
          Used only for personalised warnings — never shared.
        </div>
      </div>
    </div>
  )
}
