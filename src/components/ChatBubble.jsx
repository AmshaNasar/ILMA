import { useState, useRef, useEffect } from 'react'
import { useProfile } from '../context/ProfileContext.jsx'
import { sendChatMessage } from '../api.js'

const SUGGESTIONS = [
  'What ingredients should I avoid with PCOS?',
  'Best routine for acne-prone skin?',
  'What triggers eczema flares?',
  'Is retinol safe during pregnancy?',
  'What order do I apply skincare?',
]

export default function ChatBubble() {
  const { profile } = useProfile()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hi! I'm ILMA's ingredient advisor. Ask me about skincare ingredients, your conditions, or routines — I'll look up the research for you.`,
      source: 'knowledge_base',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (open) {
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80)
      inputRef.current?.focus()
    }
  }, [open, messages])

  const send = async (text) => {
    const msg = (text || input).trim()
    if (!msg || loading) return
    setInput('')

    const userMsg = { role: 'user', content: msg }
    setMessages((prev) => [...prev, userMsg])
    setLoading(true)

    try {
      const history = messages.filter((m) => m.role !== 'assistant' || messages.indexOf(m) > 0)
      const res = await sendChatMessage(msg, profile, history)
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.answer, source: res.source, matched: res.matched_question },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: "Sorry, I couldn't connect right now. Please try again.", source: 'error' },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Floating bubble */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          style={{
            position: 'fixed',
            bottom: 80,
            right: 18,
            width: 52,
            height: 52,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--maroon), #c0304a)',
            border: 'none',
            boxShadow: '0 4px 18px rgba(125,42,60,0.45)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 200,
          }}
          aria-label="Open AI advisor chat"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </button>
      )}

      {/* Chat drawer */}
      {open && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 300,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
          }}
        >
          {/* Backdrop */}
          <div
            onClick={() => setOpen(false)}
            style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)' }}
          />

          {/* Panel */}
          <div
            style={{
              position: 'relative',
              background: '#fff',
              borderRadius: '20px 20px 0 0',
              height: '72dvh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 -8px 40px rgba(0,0,0,0.18)',
            }}
          >
            {/* Header */}
            <div
              style={{
                background: 'linear-gradient(135deg, var(--maroon), #c0304a)',
                borderRadius: '20px 20px 0 0',
                padding: '14px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.8">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, color: '#fff' }}>ILMA Advisor</div>
                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)' }}>Ingredient & skincare Q&A</div>
              </div>
              <button
                onClick={() => setOpen(false)}
                style={{
                  marginLeft: 'auto',
                  background: 'rgba(255,255,255,0.15)',
                  border: 'none',
                  borderRadius: '50%',
                  width: 28,
                  height: 28,
                  color: '#fff',
                  fontSize: 16,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ×
              </button>
            </div>

            {/* Messages */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              {messages.map((m, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
                  }}
                >
                  <div
                    style={{
                      maxWidth: '82%',
                      padding: '9px 12px',
                      borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      background: m.role === 'user' ? 'var(--maroon)' : 'var(--light)',
                      color: m.role === 'user' ? '#fff' : 'var(--text-dark)',
                      fontSize: 13,
                      lineHeight: 1.5,
                    }}
                  >
                    {m.content}
                    {m.source === 'knowledge_base' && (
                      <div style={{ fontSize: 9, color: m.role === 'user' ? 'rgba(255,255,255,0.6)' : 'var(--text-muted)', marginTop: 4 }}>
                        From knowledge base
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <div
                    style={{
                      padding: '9px 14px',
                      background: 'var(--light)',
                      borderRadius: '16px 16px 16px 4px',
                      fontSize: 18,
                      letterSpacing: 3,
                      color: 'var(--maroon)',
                    }}
                  >
                    •••
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* Suggestions (shown when only the welcome message exists) */}
            {messages.length === 1 && (
              <div
                style={{
                  padding: '0 14px 10px',
                  display: 'flex',
                  gap: 6,
                  flexWrap: 'wrap',
                  flexShrink: 0,
                }}
              >
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    style={{
                      background: 'rgba(125,42,60,0.07)',
                      border: '1px solid rgba(125,42,60,0.15)',
                      color: 'var(--maroon)',
                      borderRadius: 20,
                      padding: '5px 10px',
                      fontSize: 11,
                      cursor: 'pointer',
                      fontWeight: 500,
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <div
              style={{
                padding: '10px 14px',
                borderTop: '1px solid var(--light)',
                display: 'flex',
                gap: 8,
                alignItems: 'center',
                flexShrink: 0,
                paddingBottom: 'max(10px, env(safe-area-inset-bottom))',
              }}
            >
              <input
                ref={inputRef}
                type="text"
                placeholder="Ask about an ingredient or routine…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && send()}
                disabled={loading}
                style={{
                  flex: 1,
                  border: '1.5px solid #e8d0d5',
                  borderRadius: 20,
                  padding: '9px 14px',
                  fontSize: 13,
                  outline: 'none',
                  background: loading ? 'var(--light)' : '#fff',
                  color: 'var(--text-dark)',
                }}
              />
              <button
                onClick={() => send()}
                disabled={!input.trim() || loading}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: input.trim() && !loading ? 'var(--maroon)' : 'var(--light)',
                  border: 'none',
                  cursor: input.trim() && !loading ? 'pointer' : 'default',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'background 0.2s',
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={input.trim() && !loading ? '#fff' : '#bbb'} strokeWidth="2">
                  <path d="m22 2-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
