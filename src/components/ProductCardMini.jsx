import { useNavigate } from 'react-router-dom'
import { useMemo } from 'react'
import { computeFCS } from '../scoring/fcs.js'
import FCSBadgeMini from './FCSBadgeMini.jsx'

export default function ProductCardMini({ product }) {
  const navigate = useNavigate()
  const fcs = useMemo(() => computeFCS(product), [product])

  return (
    <button className="product-mini" onClick={() => navigate(`/result/${product.id}`)}>
      <div className="product-mini-name">{product.name}</div>
      <div className="product-mini-cat">{product.subCategory}</div>
      <FCSBadgeMini score={fcs.total} band={fcs.band} />
    </button>
  )
}
