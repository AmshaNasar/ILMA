import { useParams, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { useMemo } from 'react'
import { computeFCS, bandColor, bandLabel } from '../scoring/fcs.js'
import { generateAdvisorWarnings } from '../advisor/rules.js'
import { getProductById, PRODUCTS } from '../data/products.js'
import { useProfile } from '../context/ProfileContext.jsx'

import FCSCircle from '../components/FCSCircle.jsx'
import DimensionBar from '../components/DimensionBar.jsx'
import AdvisorBanner from '../components/AdvisorBanner.jsx'
import BackButton from '../components/BackButton.jsx'

const REASON_TONE_BORDER = {
  green: 'var(--green)',
  amber: 'var(--amber)',
  red: 'var(--red)',
}

const CLASS_STYLE = {
  safe:    { bg: '#e0f4ec', color: '#2D7D58', label: 'Safe' },
  caution: { bg: '#fef3e0', color: '#C47C1A', label: 'Caution' },
  harmful: { bg: '#fde8e8', color: '#C0392B', label: 'Harmful' },
}

// ── Scan-result (RAG) view ────────────────────────────────────────────────────

function ScanResult({ scanResult }) {
  const navigate = useNavigate()
  const { product, rag_analysis } = scanResult
  const { ingredients: classified, overall_score, overall_band, profile_alerts } = rag_analysis

  const fcs = useMemo(() => computeFCS(product), [product])

  const safeList    = classified.filter((c) => c.classification === 'safe')
  const cautionList = classified.filter((c) => c.classification === 'caution')
  const harmfulList = classified.filter((c) => c.classification === 'harmful')

  return (
    <div className="scroll-area fade-in" style={{ paddingBottom: 100 }}>
      {/* Hero */}
      <div
        style={{
          background: 'linear-gradient(160deg, var(--maroon), var(--maroon-light))',
          padding: '52px 20px 24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <BackButton />
          <div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 22,
                fontWeight: 700,
                color: '#fff',
                lineHeight: 1.2,
              }}
            >
              {product.name}
            </div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
              OCR + RAG Analysis · {classified.length} ingredients
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <FCSCircle score={fcs.total} band={fcs.band} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', marginBottom: 6 }}>
              Female-Centric Score · {bandLabel(fcs.band)}
            </div>
            <div
              style={{
                background: 'rgba(255,255,255,0.15)',
                borderRadius: 10,
                padding: 10,
              }}
            >
              <div style={{ display: 'flex', gap: 8, justifyContent: 'space-around' }}>
                {[
                  { label: 'Safe', val: rag_analysis.safe_count, color: '#4DC78E' },
                  { label: 'Caution', val: rag_analysis.caution_count, color: '#F0B040' },
                  { label: 'Harmful', val: rag_analysis.harmful_count, color: '#E85D5D' },
                ].map((s) => (
                  <div key={s.label} style={{ textAlign: 'center' }}>
                    <div
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: 22,
                        fontWeight: 700,
                        color: s.color,
                      }}
                    >
                      {s.val}
                    </div>
                    <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.55)' }}>
                      {s.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding: 16 }}>
        {/* Profile alerts */}
        {profile_alerts.length > 0 && (
          <div
            className="card"
            style={{ background: 'transparent', boxShadow: 'none', padding: 0, marginBottom: 12 }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--maroon)',
                textTransform: 'uppercase',
                letterSpacing: 1,
                marginBottom: 8,
              }}
            >
              ✦ AI Advisor — personalised for your profile
            </div>
            {profile_alerts.map((w, i) => (
              <AdvisorBanner
                key={i}
                warning={{ id: String(i), severity: w.severity, title: w.title, message: w.message }}
              />
            ))}
          </div>
        )}

        {/* FCS Dimensions */}
        <div className="card">
          <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-dark)', marginBottom: 12 }}>
            Dimension Analysis
          </div>
          {Object.values(fcs.dimensions).map((dim, i) => (
            <DimensionBar key={dim.key} label={dim.label} score={dim.score} animateDelay={i * 80} />
          ))}
        </div>

        {/* Per-ingredient RAG breakdown */}
        {harmfulList.length > 0 && (
          <IngredientGroup
            title="Harmful Ingredients"
            items={harmfulList}
            tone="harmful"
            borderColor="var(--red)"
          />
        )}
        {cautionList.length > 0 && (
          <IngredientGroup
            title="Ingredients Needing Caution"
            items={cautionList}
            tone="caution"
            borderColor="var(--amber)"
          />
        )}
        {safeList.length > 0 && (
          <IngredientGroup
            title="Safe Ingredients"
            items={safeList}
            tone="safe"
            borderColor="var(--green)"
          />
        )}

        {/* Extracted raw text */}
        {scanResult.extracted_text && (
          <div className="card">
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 8 }}>
              Extracted Label Text
            </div>
            <div
              style={{
                fontSize: 11,
                color: 'var(--text-muted)',
                background: 'var(--light)',
                borderRadius: 8,
                padding: 10,
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {scanResult.extracted_text}
            </div>
          </div>
        )}

        <div
          style={{
            textAlign: 'center',
            fontSize: 11,
            color: 'var(--text-muted)',
            marginTop: 8,
            lineHeight: 1.5,
          }}
        >
          Analysis powered by GPT-4o Vision OCR + RAG research pipeline.
          {rag_analysis.data_source && rag_analysis.data_source !== 'OCR only'
            ? ` Product data: ${rag_analysis.data_source}.`
            : ''}
          {'\n'}Not a substitute for professional medical advice.
        </div>
      </div>
    </div>
  )
}

function IngredientGroup({ title, items, tone, borderColor }) {
  const style = CLASS_STYLE[tone]
  return (
    <div className="card">
      <div
        style={{
          fontWeight: 600,
          fontSize: 14,
          color: 'var(--text-dark)',
          marginBottom: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: style.color,
            display: 'inline-block',
            flexShrink: 0,
          }}
        />
        {title}
      </div>
      {items.map((ing, i) => (
        <IngredientCard key={i} ing={ing} style={style} borderColor={borderColor} />
      ))}
    </div>
  )
}

function IngredientCard({ ing, style, borderColor }) {
  return (
    <div
      style={{
        background: 'var(--light)',
        borderRadius: 10,
        padding: 12,
        marginBottom: 8,
        borderLeft: `3px solid ${borderColor}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: 4,
        }}
      >
        <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-dark)' }}>
          {ing.name}
        </div>
        <div
          style={{
            background: style.bg,
            color: style.color,
            fontSize: 10,
            fontWeight: 700,
            padding: '2px 8px',
            borderRadius: 20,
            flexShrink: 0,
            marginLeft: 8,
          }}
        >
          {Math.round(ing.confidence * 100)}% conf.
        </div>
      </div>

      {ing.explanation && (
        <div style={{ fontSize: 12, color: 'var(--text-mid)', lineHeight: 1.5, marginBottom: 6 }}>
          {ing.explanation}
        </div>
      )}

      {ing.risks?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {ing.risks.slice(0, 3).map((r, i) => (
            <span
              key={i}
              style={{
                background: '#fde8e8',
                color: '#C0392B',
                fontSize: 9,
                padding: '2px 7px',
                borderRadius: 12,
                fontWeight: 500,
              }}
            >
              {r}
            </span>
          ))}
        </div>
      )}

      {ing.benefits?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
          {ing.benefits.slice(0, 3).map((b, i) => (
            <span
              key={i}
              style={{
                background: '#e0f4ec',
                color: '#2D7D58',
                fontSize: 9,
                padding: '2px 7px',
                borderRadius: 12,
                fontWeight: 500,
              }}
            >
              {b}
            </span>
          ))}
        </div>
      )}

      {ing.research_findings?.length > 0 && (
        <div
          style={{
            fontSize: 10,
            color: 'var(--text-muted)',
            marginTop: 6,
            borderTop: '1px solid rgba(125,42,60,0.06)',
            paddingTop: 6,
          }}
        >
          <span style={{ fontWeight: 600 }}>Source: </span>
          {ing.research_findings[0].source}
          {ing.research_findings[0].relevance_score
            ? ` · relevance ${Math.round(ing.research_findings[0].relevance_score * 100)}%`
            : ''}
        </div>
      )}

      {ing.pubmed_papers?.length > 0 && (
        <div
          style={{
            marginTop: 8,
            borderTop: '1px solid rgba(125,42,60,0.08)',
            paddingTop: 8,
          }}
        >
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: 'var(--maroon)',
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              marginBottom: 6,
            }}
          >
            Published Research
          </div>
          {ing.pubmed_papers.map((paper, i) => (
            <a
              key={i}
              href={paper.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'block',
                background: 'rgba(125,42,60,0.04)',
                borderRadius: 8,
                padding: '7px 9px',
                marginBottom: 5,
                textDecoration: 'none',
                borderLeft: '2px solid var(--maroon)',
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--maroon)',
                  lineHeight: 1.35,
                  marginBottom: 2,
                }}
              >
                {paper.title}
              </div>
              {paper.abstract_snippet && (
                <div
                  style={{
                    fontSize: 10,
                    color: 'var(--text-muted)',
                    lineHeight: 1.4,
                    marginBottom: 3,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {paper.abstract_snippet}
                </div>
              )}
              <div style={{ fontSize: 9, color: 'var(--text-muted)', opacity: 0.75 }}>
                {paper.citation || `${paper.journal} ${paper.year}`} · PubMed {paper.pmid}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Static product (DB) view — unchanged ────────────────────────────────────

export default function Result() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { profile } = useProfile()

  // ── RAG scan result path ─────────────────────────────────────────────────
  const scanResult = location.state?.scanResult
  if (productId === 'scan' || scanResult) {
    if (!scanResult) return <Navigate to="/scanner" replace />
    return <ScanResult scanResult={scanResult} />
  }

  // ── Static product from DB ───────────────────────────────────────────────
  const product = getProductById(productId)

  const fcs     = useMemo(() => (product ? computeFCS(product)                          : null), [product])
  const warnings = useMemo(() => (product ? generateAdvisorWarnings(profile, product) : []), [profile, product])
  const alternatives = useMemo(() => {
    if (!product || !fcs) return []
    return PRODUCTS.filter(
      (p) => p.id !== product.id && p.subCategory === product.subCategory,
    )
      .map((p) => ({ product: p, fcs: computeFCS(p) }))
      .filter((a) => a.fcs.total > fcs.total)
      .sort((a, b) => b.fcs.total - a.fcs.total)
      .slice(0, 3)
  }, [product, fcs])

  if (!product) return <Navigate to="/home" replace />

  return (
    <div className="scroll-area fade-in" style={{ paddingBottom: 100 }}>
      {/* Header — FCS hero */}
      <div
        style={{
          background: `linear-gradient(160deg, var(--maroon), var(--maroon-light))`,
          padding: '52px 20px 24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <BackButton />
          <div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 22,
                fontWeight: 700,
                color: '#fff',
                lineHeight: 1.2,
              }}
            >
              {product.name}
            </div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>
              {product.subCategory} · {product.manufacturer}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <FCSCircle score={fcs.total} band={fcs.band} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', marginBottom: 6 }}>
              Female-Centric Score · {bandLabel(fcs.band)}
            </div>
            <div
              style={{
                background: 'rgba(255,255,255,0.15)',
                borderRadius: 10,
                padding: 10,
              }}
            >
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)', lineHeight: 1.45 }}>
                Composite of 5 dimensions per ILMA methodology v2.0.
                Tap any dimension below for details.
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding: 16 }}>
        {warnings.length > 0 && (
          <div
            className="card"
            style={{ background: 'transparent', boxShadow: 'none', padding: 0, marginBottom: 12 }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: 'var(--maroon)',
                textTransform: 'uppercase',
                letterSpacing: 1,
                marginBottom: 8,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              ✦ AI Advisor — personalised for your profile
            </div>
            {warnings.map((w) => (
              <AdvisorBanner key={w.id} warning={w} />
            ))}
          </div>
        )}

        <div className="card">
          <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-dark)', marginBottom: 12 }}>
            Dimension Analysis
          </div>
          {Object.values(fcs.dimensions).map((dim, i) => (
            <DimensionBar key={dim.key} label={dim.label} score={dim.score} animateDelay={i * 80} />
          ))}
        </div>

        <div className="card">
          <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-dark)', marginBottom: 12 }}>
            Why this score?
          </div>
          {Object.values(fcs.dimensions).flatMap((d) =>
            d.reasons.map((r, i) => (
              <div
                key={`${d.key}-${i}`}
                style={{
                  background: 'var(--light)',
                  borderRadius: 10,
                  padding: 12,
                  marginBottom: 8,
                  borderLeft: `3px solid ${REASON_TONE_BORDER[r.tone]}`,
                }}
              >
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                  {d.label}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-dark)', lineHeight: 1.4 }}>
                  {r.text}
                </div>
              </div>
            )),
          )}
        </div>

        {product.femaleSpecificADRs?.length > 0 && (
          <div className="card">
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>
              Female-Specific Side Effects
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {product.femaleSpecificADRs.map((adr, i) => {
                const tone =
                  adr.femaleRate >= 30 ? 'red' : adr.femaleRate >= 15 ? 'amber' : 'green'
                return (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 10px',
                      background: 'var(--light)',
                      borderRadius: 8,
                    }}
                  >
                    <span style={{ fontSize: 13, color: 'var(--text-dark)' }}>
                      {adr.name}
                      {adr.conditionTag && (
                        <span
                          className="tag tag-maroon"
                          style={{ fontSize: 9, marginLeft: 6, padding: '1px 6px' }}
                        >
                          {adr.conditionTag}
                        </span>
                      )}
                    </span>
                    <span className={`tag tag-${tone}`} style={{ fontSize: 10, margin: 0 }}>
                      {adr.femaleRate}%
                      {adr.maleRate != null && ` / ♂ ${adr.maleRate}%`}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="card">
          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 10 }}>Ingredient Flags</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {product.ingredients.map((ing, i) => {
              const flagSet = new Set(ing.flags || [])
              let tag = null
              if (flagSet.has('endocrine_disruptor'))
                tag = { tone: 'red', label: 'Endocrine' }
              else if (flagSet.has('pregnancy_unsafe'))
                tag = { tone: 'red', label: 'Pregnancy' }
              else if (flagSet.has('comedogenic'))
                tag = { tone: 'amber', label: 'Comedogenic' }
              else if (flagSet.has('irritant')) tag = { tone: 'amber', label: 'Irritant' }
              else if (flagSet.has('drying')) tag = { tone: 'amber', label: 'Drying' }
              else if (flagSet.has('undisclosed'))
                tag = { tone: 'amber', label: 'Undisclosed' }
              else tag = { tone: 'green', label: 'Safe' }
              return (
                <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span
                    className={`tag tag-${tag.tone}`}
                    style={{ fontSize: 10, whiteSpace: 'nowrap', minWidth: 78, textAlign: 'center' }}
                  >
                    {tag.label}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-dark)' }}>{ing.name}</span>
                </div>
              )
            })}
          </div>
        </div>

        {alternatives.length > 0 && (
          <div className="card">
            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>
              Better Alternatives
            </div>
            {alternatives.map(({ product: alt, fcs: altFcs }) => (
              <button
                key={alt.id}
                className="alt-card"
                style={{ width: '100%', cursor: 'pointer' }}
                onClick={() => navigate(`/result/${alt.id}`)}
              >
                <div className="alt-emoji" style={{ background: '#e0f4ec' }}>
                  {alt.image}
                </div>
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{alt.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {alt.subCategory}
                  </div>
                </div>
                <div className="alt-score" style={{ color: bandColor(altFcs.band) }}>
                  {altFcs.total}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
