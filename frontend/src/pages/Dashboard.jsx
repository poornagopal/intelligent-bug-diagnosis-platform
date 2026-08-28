import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import client from '../api/client'
import { useAuth } from '../context/AuthContext.jsx'
import StatCard from '../components/StatCard.jsx'
import SeverityBadge from '../components/SeverityBadge.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

export default function Dashboard() {
  const { user } = useAuth()
  const [summary, setSummary] = useState(null)
  const [recentBugs, setRecentBugs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const [summaryRes, bugsRes] = await Promise.all([
          client.get('/analytics/summary'),
          client.get('/bugs', { params: { page: 1, page_size: 5 } }),
        ])
        if (!cancelled) {
          setSummary(summaryRes.data)
          setRecentBugs(bugsRes.data.items)
        }
      } catch (err) {
        if (!cancelled) setError('Could not load dashboard data. Is the backend running?')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Hey {user?.full_name?.split(' ')[0] || 'there'} 👋</h2>
        <p className="text-sm text-slate-500 mt-1">Here's what's happening across your team's bug queue.</p>
      </div>

      {error && (
        <div className="rounded-lg bg-alert-critical/10 border border-alert-critical/30 px-4 py-3 text-sm text-alert-critical">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total bugs" value={loading ? '—' : summary?.total_bugs ?? 0} accent="signal" />
        <StatCard label="Open" value={loading ? '—' : summary?.open_bugs ?? 0} accent="medium" />
        <StatCard label="Resolved" value={loading ? '—' : summary?.resolved_bugs ?? 0} accent="signal" />
        <StatCard label="Critical" value={loading ? '—' : summary?.critical_bugs ?? 0} accent="critical" />
      </div>

      <div className="panel">
        <div className="flex items-center justify-between px-5 py-4 border-b border-overlay/5">
          <h3 className="text-sm font-semibold text-slate-200">Recently reported</h3>
          <Link to="/bugs" className="text-xs font-medium text-signal-400 hover:text-signal-300">
            View all →
          </Link>
        </div>

        {loading ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">Loading recent bugs…</div>
        ) : recentBugs.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-slate-400">No bugs reported yet.</p>
            <Link to="/submit-bug" className="btn-primary mt-4 inline-flex">
              Submit your first bug
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-overlay/5">
            {recentBugs.map((bug) => (
              <li key={bug.id}>
                <Link
                  to={`/bugs/${bug.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-overlay/[0.03] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-200 truncate">{bug.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      #{bug.id} · reported by {bug.reporter.full_name}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <SeverityBadge severity={bug.severity} />
                    <StatusBadge status={bug.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Link
          to="/submit-bug"
          className="panel p-5 flex items-center gap-4 hover:border-signal-500/30 transition-colors group"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-signal-500/15 ring-1 ring-signal-500/30 shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-5 w-5 text-signal-400">
              <path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-100 group-hover:text-signal-400 transition-colors">
              Submit a bug
            </p>
            <p className="text-xs text-slate-500">Log a new bug report or error trace</p>
          </div>
        </Link>

        <Link
          to="/analytics"
          className="panel p-5 flex items-center gap-4 hover:border-signal-500/30 transition-colors group"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-alert-medium/15 ring-1 ring-alert-medium/30 shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-5 w-5 text-alert-medium">
              <path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M4 19V9m6 10V5m6 14v-7m6 7V3" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-100 group-hover:text-alert-medium transition-colors">
              View analytics
            </p>
            <p className="text-xs text-slate-500">Severity, status, and category trends</p>
          </div>
        </Link>
      </div>
    </div>
  )
}
