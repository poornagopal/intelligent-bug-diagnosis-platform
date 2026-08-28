import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client'
import SeverityBadge from '../components/SeverityBadge.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

const SEVERITIES = ['Critical', 'High', 'Medium', 'Low']
const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed']
const PAGE_SIZE = 10

export default function BugHistory() {
  const [bugs, setBugs] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [severity, setSeverity] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await client.get('/bugs', {
        params: {
          page,
          page_size: PAGE_SIZE,
          search: search || undefined,
          severity: severity || undefined,
          status: status || undefined,
        },
      })
      setBugs(data.items)
      setTotal(data.total)
    } catch (err) {
      setError('Could not load bug history.')
    } finally {
      setLoading(false)
    }
  }, [page, search, severity, status])

  useEffect(() => {
    load()
  }, [load])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="space-y-5">
      <div className="panel p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500"
          >
            <path strokeWidth="1.6" strokeLinecap="round" d="m21 21-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
          </svg>
          <input
            className="input-field pl-9"
            placeholder="Search by title or description…"
            value={search}
            onChange={(e) => {
              setPage(1)
              setSearch(e.target.value)
            }}
          />
        </div>

        <select
          className="input-field w-auto"
          value={severity}
          onChange={(e) => {
            setPage(1)
            setSeverity(e.target.value)
          }}
        >
          <option value="">All severities</option>
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          className="input-field w-auto"
          value={status}
          onChange={(e) => {
            setPage(1)
            setStatus(e.target.value)
          }}
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <Link to="/submit-bug" className="btn-primary shrink-0">
          + New bug
        </Link>
      </div>

      {error && (
        <div className="rounded-lg bg-alert-critical/10 border border-alert-critical/30 px-4 py-3 text-sm text-alert-critical">
          {error}
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-overlay/5 text-left text-xs uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3 font-medium">Bug</th>
                <th className="px-5 py-3 font-medium">Severity</th>
                <th className="px-5 py-3 font-medium">Priority</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Reported</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-overlay/5">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">Loading…</td>
                </tr>
              ) : bugs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    No bugs match these filters.
                  </td>
                </tr>
              ) : (
                bugs.map((bug) => (
                  <tr key={bug.id} className="hover:bg-overlay/[0.03] transition-colors">
                    <td className="px-5 py-3.5">
                      <Link to={`/bugs/${bug.id}`} className="text-slate-200 font-medium hover:text-signal-400">
                        {bug.title}
                      </Link>
                      <p className="text-xs text-slate-500 mt-0.5">#{bug.id} · {bug.category || 'Uncategorized'}</p>
                    </td>
                    <td className="px-5 py-3.5"><SeverityBadge severity={bug.severity} /></td>
                    <td className="px-5 py-3.5 text-slate-400 font-mono text-xs">{bug.priority}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={bug.status} /></td>
                    <td className="px-5 py-3.5 text-slate-500 text-xs">
                      {new Date(bug.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-t border-overlay/5 text-xs text-slate-500">
          <span>
            {total === 0 ? 'No results' : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} of ${total}`}
          </span>
          <div className="flex items-center gap-2">
            <button
              className="btn-secondary px-3 py-1.5 text-xs"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span>Page {page} of {totalPages}</span>
            <button
              className="btn-secondary px-3 py-1.5 text-xs"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
