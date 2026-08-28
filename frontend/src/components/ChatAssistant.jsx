import React, { useState, useRef, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import client from '../api/client'

const SUGGESTIONS = [
  'List critical bugs',
  "What's the health score?",
  'Show similar bugs to #1',
]

export default function ChatAssistant() {
  const { id: bugIdFromRoute } = useParams()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hi! I can look up critical bugs, find similar past issues, explain a stack trace, suggest a fix, or check the project health score. What do you need?",
      relatedBugIds: [],
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, open])

  const send = async (text) => {
    const message = (text ?? input).trim()
    if (!message || sending) return

    setMessages((m) => [...m, { role: 'user', text: message }])
    setInput('')
    setSending(true)

    try {
      const contextBugId = bugIdFromRoute ? Number(bugIdFromRoute) : undefined
      const { data } = await client.post('/chat', { message, context_bug_id: contextBugId })
      setMessages((m) => [...m, { role: 'assistant', text: data.reply, relatedBugIds: data.related_bug_ids || [] }])
    } catch (err) {
      setMessages((m) => [...m, { role: 'assistant', text: "Sorry, I couldn't process that. Please try again.", relatedBugIds: [] }])
    } finally {
      setSending(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    send()
  }

  return (
    <>
      {open && (
        <div className="fixed bottom-20 right-6 z-30 w-80 sm:w-96 panel flex flex-col shadow-2xl" style={{ maxHeight: '70vh' }}>
          <div className="flex items-center justify-between px-4 py-3 border-b border-overlay/5">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-signal-400" />
              <p className="text-sm font-semibold text-slate-200">Bug Assistant</p>
            </div>
            <button onClick={() => setOpen(false)} className="text-slate-500 hover:text-slate-300">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-4 w-4">
                <path strokeWidth="1.6" strokeLinecap="round" d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[240px]">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 text-xs whitespace-pre-wrap leading-relaxed ${
                    m.role === 'user' ? 'bg-signal-500 text-ink-950' : 'bg-overlay/5 text-slate-300'
                  }`}
                >
                  {m.text}
                  {m.relatedBugIds && m.relatedBugIds.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {m.relatedBugIds.map((id) => (
                        <Link
                          key={id}
                          to={`/bugs/${id}`}
                          className="text-[11px] rounded-full bg-canvas/40 px-2 py-0.5 text-signal-400 hover:text-signal-300"
                        >
                          #{id}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="rounded-lg bg-overlay/5 px-3 py-2 text-xs text-slate-500">Thinking…</div>
              </div>
            )}
          </div>

          {messages.length <= 1 && (
            <div className="px-4 pb-2 flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-[11px] rounded-full bg-overlay/5 px-2.5 py-1 text-slate-400 hover:bg-overlay/10 hover:text-slate-200"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2 px-3 py-3 border-t border-overlay/5">
            <input
              className="input-field text-xs py-2"
              placeholder="Ask about your bugs…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
            />
            <button type="submit" className="btn-primary px-3 py-2 text-xs" disabled={sending || !input.trim()}>
              Send
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-signal-500 text-ink-950 shadow-lg hover:bg-signal-400 transition-colors"
        aria-label="Toggle bug assistant"
      >
        {open ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-5 w-5">
            <path strokeWidth="1.8" strokeLinecap="round" d="M18 6 6 18M6 6l12 12" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-5 w-5">
            <path strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
          </svg>
        )}
      </button>
    </>
  )
}
