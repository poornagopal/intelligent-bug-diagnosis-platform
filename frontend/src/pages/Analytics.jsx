import React, { useEffect, useState } from 'react'
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import { Doughnut, Bar, Line } from 'react-chartjs-2'
import client from '../api/client'
import StatCard from '../components/StatCard.jsx'

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler)

const SEVERITY_COLORS = {
  Critical: '#f2495c',
  High: '#f5a524',
  Medium: '#4fb2f0',
  Low: '#8a94a6',
}

const STATUS_COLORS = {
  Open: '#4fb2f0',
  'In Progress': '#fbbf24',
  Resolved: '#22c58f',
  Closed: '#64748b',
}

const legendTextColor = '#94a3b8'

export default function Analytics() {
  const [summary, setSummary] = useState(null)
  const [health, setHealth] = useState(null)
  const [teamPerf, setTeamPerf] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const [summaryRes, healthRes, teamRes] = await Promise.all([
          client.get('/analytics/summary'),
          client.get('/analytics/health-score'),
          client.get('/analytics/team-performance'),
        ])
        if (!cancelled) {
          setSummary(summaryRes.data)
          setHealth(healthRes.data)
          setTeamPerf(teamRes.data)
        }
      } catch (err) {
        if (!cancelled) setError('Could not load analytics data.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return <div className="text-sm text-slate-500 py-10 text-center">Loading analytics…</div>
  }

  if (error || !summary) {
    return (
      <div className="rounded-lg bg-alert-critical/10 border border-alert-critical/30 px-4 py-3 text-sm text-alert-critical">
        {error || 'No data available.'}
      </div>
    )
  }

  const severityData = {
    labels: summary.by_severity.map((s) => s.label),
    datasets: [
      {
        data: summary.by_severity.map((s) => s.count),
        backgroundColor: summary.by_severity.map((s) => SEVERITY_COLORS[s.label] || '#64748b'),
        borderWidth: 0,
      },
    ],
  }

  const statusData = {
    labels: summary.by_status.map((s) => s.label),
    datasets: [
      {
        data: summary.by_status.map((s) => s.count),
        backgroundColor: summary.by_status.map((s) => STATUS_COLORS[s.label] || '#64748b'),
        borderWidth: 0,
      },
    ],
  }

  const categoryData = {
    labels: summary.by_category.map((c) => c.label),
    datasets: [
      {
        label: 'Bugs',
        data: summary.by_category.map((c) => c.count),
        backgroundColor: '#22c58f',
        borderRadius: 6,
        maxBarThickness: 32,
      },
    ],
  }

  const trendData = {
    labels: summary.trend_last_30_days.map((p) =>
      new Date(p.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    ),
    datasets: [
      {
        label: 'Bugs reported',
        data: summary.trend_last_30_days.map((p) => p.count),
        borderColor: '#22c58f',
        backgroundColor: 'rgba(34, 197, 143, 0.12)',
        fill: true,
        tension: 0.35,
        pointRadius: 0,
      },
    ],
  }

  const doughnutOptions = {
    plugins: {
      legend: { position: 'bottom', labels: { color: legendTextColor, boxWidth: 10, padding: 16 } },
    },
    cutout: '65%',
  }

  const barOptions = {
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { color: legendTextColor }, grid: { display: false } },
      y: { ticks: { color: legendTextColor }, grid: { color: 'rgba(255,255,255,0.05)' }, beginAtZero: true },
    },
  }

  const lineOptions = {
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { color: legendTextColor, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 }, grid: { display: false } },
      y: { ticks: { color: legendTextColor }, grid: { color: 'rgba(255,255,255,0.05)' }, beginAtZero: true },
    },
  }

  const teamData = {
    labels: teamPerf.map((t) => t.label),
    datasets: [
      {
        label: 'Bugs resolved',
        data: teamPerf.map((t) => t.count),
        backgroundColor: '#4fb2f0',
        borderRadius: 6,
        maxBarThickness: 28,
      },
    ],
  }

  const HEALTH_STATUS_COLORS = {
    Excellent: 'text-signal-400',
    Good: 'text-signal-400',
    Fair: 'text-alert-medium',
    Poor: 'text-alert-high',
    Critical: 'text-alert-critical',
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total bugs" value={summary.total_bugs} accent="signal" />
        <StatCard label="Open" value={summary.open_bugs} accent="medium" />
        <StatCard label="Resolved" value={summary.resolved_bugs} accent="signal" />
        <StatCard label="Critical" value={summary.critical_bugs} accent="critical" />
      </div>

      {health && (
        <div className="panel p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-200">Project health score</h3>
            <div className="flex items-baseline gap-2">
              <span className={`font-display text-2xl font-semibold ${HEALTH_STATUS_COLORS[health.status] || 'text-slate-300'}`}>
                {health.score}
              </span>
              <span className="text-xs text-slate-500">/ 100 · {health.status}</span>
            </div>
          </div>
          <div className="h-2 rounded-full bg-overlay/5 overflow-hidden mb-4">
            <div
              className={`h-full rounded-full ${health.score >= 70 ? 'bg-signal-500' : health.score >= 50 ? 'bg-alert-medium' : health.score >= 30 ? 'bg-alert-high' : 'bg-alert-critical'}`}
              style={{ width: `${health.score}%` }}
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            {health.breakdown.map((b, i) => (
              <div key={i} className="flex items-start justify-between gap-3 text-xs bg-canvas/40 rounded-lg px-3 py-2">
                <div>
                  <p className="text-slate-300 font-medium">{b.label}</p>
                  <p className="text-slate-500 mt-0.5">{b.detail}</p>
                </div>
                {b.penalty !== 0 && <span className="text-alert-high shrink-0">{b.penalty}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="panel p-5">
        <h3 className="text-sm font-semibold text-slate-200 mb-4">Bugs reported — last 30 days</h3>
        <div className="h-56">
          <Line data={trendData} options={lineOptions} />
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="panel p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-4">By severity</h3>
          <div className="h-64">
            <Doughnut data={severityData} options={doughnutOptions} />
          </div>
        </div>
        <div className="panel p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-4">By status</h3>
          <div className="h-64">
            <Doughnut data={statusData} options={doughnutOptions} />
          </div>
        </div>
      </div>

      <div className="panel p-5">
        <h3 className="text-sm font-semibold text-slate-200 mb-4">By category</h3>
        <div className="h-64">
          <Bar data={categoryData} options={barOptions} />
        </div>
      </div>

      {teamPerf.length > 0 && (
        <div className="panel p-5">
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Team performance — bugs resolved</h3>
          <div className="h-64">
            <Bar data={teamData} options={barOptions} />
          </div>
        </div>
      )}
    </div>
  )
}
