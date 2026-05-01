import { useNavigate, Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { useProfile } from '../context/ProfileContext.jsx'
import { PRODUCTS, getProductById } from '../data/products.js'
import { RESEARCH_CAMPAIGNS } from '../data/research.js'
import { computeFCS, bandColor } from '../scoring/fcs.js'
import ProductCardMini from '../components/ProductCardMini.jsx'

export default function Home() {
  const navigate = useNavigate()
  const { profile } = useProfile()

  // Recent scans — show profile.recentScans if any, otherwise pick a default trio
  const recents = useMemo(() => {
    if (profile.recentScans?.length) {
      return profile.recentScans
        .map((id) => getProductById(id))
        .filter(Boolean)
    }
    return [
      getProductById('cetaphil-gentle-wash'),
      getProductById('nurofen-400'),
      getProductById('la-roche-spf50'),
    ]
  }, [profile.recentScans])

  // Top rated this week — sort all products by FCS descending
  const topRated = useMemo(
    () =>
      [...PRODUCTS]
        .map((p) => ({ product: p, fcs: computeFCS(p) }))
        .sort((a, b) => b.fcs.total - a.fcs.total)
        .slice(0, 2),
    []
  )

  const featured = RESEARCH_CAMPAIGNS[0]
  const featuredPct = Math.round((featured.raised / featured.goal) * 100)

  const firstName = profile.name?.split(' ')[0] || 'there'

  const [searchQuery, setSearchQuery] = useState('')
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return []
    return PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.subCategory?.toLowerCase().includes(q) ||
        p.manufacturer?.toLowerCase().includes(q),
    )
      .map((p) => ({ product: p, fcs: computeFCS(p) }))
      .slice(0, 6)
  }, [searchQuery])

  return (
    <div className="scroll-area fade-in" style={{ paddingBottom: 80 }}>
      <header className="header">
        <div className="header-row">
          <div>
            <div className="greeting">Hello, {firstName} ✦</div>
            <div className="tagline">Built for your biology</div>
          </div>
          <Link to="/profile" className="avatar" aria-label="Profile">
            {profile.initial}
          </Link>
        </div>
      </header>

      <button className="scan-card" onClick={() => navigate('/scanner')}>
        <div className="scan-icon">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8">
            <rect x="2" y="2" width="20" height="20" rx="4" />
            <path d="M7 10h10M7 14h10" />
            <path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4" />
          </svg>
        </div>
        <div>
          <h3>Scan a Product</h3>
          <p>Instant FCS score + safety analysis</p>
        </div>
      </button>

      <div style={{ position: 'relative', margin: '0 16px' }}>
        <div className="search-bar" style={{ margin: 0 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C97A8A" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="text"
            placeholder="Search products by name…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 16, lineHeight: 1, padding: 0 }}
            >
              ×
            </button>
          )}
        </div>

        {searchResults.length > 0 && (
          <div
            style={{
              position: 'absolute',
              top: 'calc(100% + 6px)',
              left: 0,
              right: 0,
              background: '#fff',
              borderRadius: 14,
              boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
              zIndex: 100,
              overflow: 'hidden',
            }}
          >
            {searchResults.map(({ product, fcs }) => (
              <button
                key={product.id}
                onClick={() => { navigate(`/result/${product.id}`); setSearchQuery('') }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  width: '100%',
                  padding: '11px 14px',
                  border: 'none',
                  borderBottom: '1px solid var(--light)',
                  background: 'none',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span style={{ fontSize: 22 }}>{product.image}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-dark)' }}>{product.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{product.subCategory}</div>
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: bandColor(fcs.band) }}>{fcs.total}</div>
              </button>
            ))}
          </div>
        )}

        {searchQuery.trim() && searchResults.length === 0 && (
          <div
            style={{
              position: 'absolute',
              top: 'calc(100% + 6px)',
              left: 0,
              right: 0,
              background: '#fff',
              borderRadius: 14,
              boxShadow: '0 8px 30px rgba(0,0,0,0.12)',
              zIndex: 100,
              padding: '16px',
              textAlign: 'center',
              fontSize: 13,
              color: 'var(--text-muted)',
            }}
          >
            No products found — try scanning the label instead.
          </div>
        )}
      </div>

      <div className="section">
        <div className="section-header">
          <div className="section-title">Your Recent Scans</div>
          <div className="see-all">See all</div>
        </div>
        <div className="h-scroll" style={{ paddingBottom: 4 }}>
          {recents.map((p) => (
            <ProductCardMini key={p.id} product={p} />
          ))}
        </div>
      </div>

      <div className="section">
        <div className="section-header">
          <div className="section-title">Community Highlights</div>
          <Link to="/community" className="see-all">
            See all
          </Link>
        </div>
        <div
          className="card"
          style={{ cursor: 'pointer' }}
          onClick={() => navigate('/community')}
        >
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <div className="post-avatar">A*</div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                <span className="tag tag-maroon" style={{ fontSize: 10 }}>
                  PCOS
                </span>{' '}
                Anonymous user
              </div>
              <div className="post-text">
                "Has anyone tried the new Inositol supplements? My endocrinologist said the
                research on women specifically is still sparse but anecdotally I've seen huge
                improvements."
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="section">
        <div className="section-header">
          <div className="section-title">Top Rated This Week</div>
        </div>
        {topRated.map(({ product, fcs }) => (
          <button
            key={product.id}
            className="alt-card alt-on-white"
            style={{ cursor: 'pointer', width: '100%' }}
            onClick={() => navigate(`/result/${product.id}`)}
          >
            <div className="alt-emoji">{product.image}</div>
            <div style={{ flex: 1, textAlign: 'left' }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-dark)' }}>
                {product.name}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {product.subCategory}
              </div>
            </div>
            <div className="alt-score" style={{ color: 'var(--green)' }}>
              {fcs.total}
            </div>
          </button>
        ))}
      </div>

      <div className="section">
        <div className="section-header">
          <div className="section-title">Research Spotlight</div>
          <Link to="/research" className="see-all">
            Fund →
          </Link>
        </div>
        <div className="spotlight-card" onClick={() => navigate('/research')}>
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
            Featured Campaign
          </div>
          <h4>{featured.title}</h4>
          <div style={{ fontSize: 12, color: 'var(--text-mid)', marginTop: 4 }}>
            {featured.researcher} · {featured.institution} · AED{' '}
            {featured.raised.toLocaleString()} raised
          </div>
          <div className="mini-progress">
            <div className="mini-progress-fill" style={{ width: `${featuredPct}%` }} />
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
            {featuredPct}% funded · {featured.backers} backers · {featured.daysLeft} days left
          </div>
        </div>
      </div>
    </div>
  )
}
