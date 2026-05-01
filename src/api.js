/**
 * ILMA RAG Backend — client helpers.
 *
 * Base URL reads from VITE_API_URL env var so the dev proxy in vite.config.js
 * can forward /api/* to http://localhost:8000 without CORS issues.
 */

const BASE = import.meta.env.VITE_API_URL ?? ''

/**
 * Analyse a product-label image against the user's health profile.
 *
 * @param {File}   imageFile    A File object from an <input type="file">
 * @param {object} profile      The ILMA user profile from ProfileContext
 * @param {string} [productName] Optional product name override
 * @returns {Promise<object>}   Backend response: { product, rag_analysis, extracted_text, scan_id }
 */
export async function analyzeProductImage(imageFile, profile, productName = '') {
  const form = new FormData()
  form.append('image', imageFile)
  form.append('profile', JSON.stringify(profile))
  if (productName) form.append('product_name', productName)

  const res = await fetch(`${BASE}/api/analyze`, { method: 'POST', body: form })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail ?? `Server error ${res.status}`)
  }
  return res.json()
}

/**
 * Dev-only: analyse a plain-text ingredient string.
 *
 * @param {string} ingredientsText  Comma-separated ingredient list
 * @param {object} profile
 * @returns {Promise<object>}
 */
export async function sendChatMessage(message, profile, history = []) {
  const res = await fetch(`${BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, profile, history }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail ?? `Server error ${res.status}`)
  }
  return res.json()
}

export async function analyzeIngredientsText(ingredientsText, profile) {
  const res = await fetch(`${BASE}/api/analyze-text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ingredients: ingredientsText, profile }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail ?? `Server error ${res.status}`)
  }
  return res.json()
}
