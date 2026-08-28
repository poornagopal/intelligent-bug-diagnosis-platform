import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client'
import SeverityBadge from '../components/SeverityBadge.jsx'

const PAGE_SIZE = 10

export default function KnowledgeBase() {
  const [entries, setEntries] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await client.get('/knowledge-base', {
        params: { page, page_size: PAGE_SIZE, search: search || undefined },
      })
      setEntries(data.items)
      setTotal(data.total)
    } catch (err) {
      setError('Could not load the knowledge base.')
    } finally {
      setLoading(false)
    }
  }, [page, search])

  useEffect(() => {
    load()
  }, [load])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-500">
        Every resolved bug with recorded resolution notes — the team's accumulated "how we actually fixed this."
        This is what grounds the Duplicate Detection and Root Cause agents.
      </p>

      <div className="panel p-4">
        <div className="relative">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500">
            <path strokeWidth="1.6" strokeLinecap="round" d="m21 21-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
          </svg>
          <input
            className="input-field pl-9"
            placeholder="Search resolved bugs and fixes…"
            value={search}
            onChange={(e) => {
              setPage(1)
              setSearch(e.target.value)
            }}
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-alert-critical/10 border border-alert-critical/30 px-4 py-3 text-sm text-alert-critical">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-slate-500 py-10 text-center">Loading knowledge base…</div>
      ) : entries.length === 0 ? (
        <div className="panel p-10 text-center">
          <p className="text-sm text-slate-400">
            {search ? 'No resolved bugs match that search.' : 'No resolved bugs with notes yet.'}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            Resolve a bug and add resolution notes on its detail page to start building this out.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <Link key={entry.id} to={`/bugs/${entry.id}`} className="panel p-5 block hover:border-signal-500/30 transition-colors">
              <div className="flex items-start justify-between gap-3 mb-2">
                <h3 className="text-sm font-semibold text-slate-100">{entry.title}</h3>
                <SeverityBadge severity={entry.severity} />
              </div>
              <p className="text-xs text-slate-500 mb-3 line-clamp-2">{entry.description}</p>
              <div className="rounded-lg bg-signal-500/5 border border-signal-500/15 px-3.5 py-2.5">
                <p className="text-[11px] uppercase tracking-wider text-signal-400/80 mb-1">Resolution</p>
                <p className="text-xs text-slate-300">{entry.resolution_notes}</p>
              </div>
              <div className="flex items-center gap-3 mt-3 text-[11px] text-slate-600">
                <span>#{entry.id}</span>
                {entry.category && <span>{entry.category}</span>}
                {entry.project && <span>{entry.project}</span>}
                {entry.resolved_at && <span>Resolved {new Date(entry.resolved_at).toLocaleDateString()}</span>}
              </div>
            </Link>
          ))}

          <div className="flex items-center justify-between px-1 py-2 text-xs text-slate-500">
            <span>{total} total entr{total === 1 ? 'y' : 'ies'}</span>
            <div className="flex items-center gap-2">
              <button className="btn-secondary px-3 py-1.5 text-xs" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn-secondary px-3 py-1.5 text-xs" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
