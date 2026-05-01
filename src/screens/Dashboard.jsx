import { useMemo } from 'react'
import {
  PRODUCTS,
  getAllParentCompanies,
  getProductsByParentCompany,
} from '../data/products.js'
import { aggregateBrandFCS, bandColor } from '../scoring/fcs.js'
import DimensionBar from '../components/DimensionBar.jsx'

export default function Dashboard() {
  const rankings = useMemo(() => {
    const companies = getAllParentCompanies()
    return companies
      .map((c) => {
        const products = getProductsByParentCompany(c)
        return {
          name: c,
          aggregate: aggregateBrandFCS(products),
          productCount: products.length,
        }
      })
      .filter((r) => r.aggregate)
      .sort((a, b) => b.aggregate.total - a.aggregate.total)
  }, [])

  return (
    <div className="scroll-area fade-in" style={{ paddingBottom: 100 }}>
      <header className="header">
        <div className="greeting">Brand Accountability</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
          FCS Aggregate Rankings · {PRODUCTS.length} products tracked
        </div>
      </header>

      <div style={{ padding: '0 16px' }}>
        <div
          style={{
            background: 'var(--white)',
            borderRadius: 12,
            padding: 12,
            marginBottom: 16,
            border: '1px solid #f0e0e5',
            display: 'flex',
            gap: 10,
            alignItems: 'flex-start',
          }}
        >
          <span style={{ fontSize: 16 }}>📊</span>
          <div style={{ fontSize: 11, color: 'var(--text-mid)', lineHeight: 1.5 }}>
            Rankings are computed live from each company's product portfolio. Scores update
            as new clinical data, ingredient analysis, and community reports are added.
            Companies cannot pay to alter their score.
          </div>
        </div>

        {rankings.map((r, i) => {
          const score = r.aggregate.total
          const color = bandColor(r.aggregate.band)
          return (
            <div key={r.name} className="corp-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <div className="corp-rank">{i + 1}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-dark)' }}>
                    {r.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {r.productCount} products tracked
                  </div>
                </div>
                <div>
                  <div className="corp-score" style={{ color }}>
                    {score}
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      color,
                      textAlign: 'right',
                      textTransform: 'uppercase',
                      fontWeight: 600,
                      letterSpacing: 0.5,
                    }}
                  >
                    {r.aggregate.band === 'green'
                      ? 'Strong'
                      : r.aggregate.band === 'amber'
                      ? 'Mixed'
                      : 'Weak'}
                  </div>
                </div>
              </div>

              <DimensionBar
                label="Inclusion"
                score={r.aggregate.dimensions.inclusion.score}
              />
              <DimensionBar
                label="Diversity"
                score={r.aggregate.dimensions.diversity.score}
              />
              <DimensionBar
                label="Hormonal Relevance"
                score={r.aggregate.dimensions.hormonal.score}
              />
              <DimensionBar
                label="Side Effect Transparency"
                score={r.aggregate.dimensions.transparency.score}
              />

              <button className="btn-secondary" style={{ width: '100%', marginTop: 8 }}>
                Share Scorecard
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
