import React from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: 'grid' },
  { to: '/submit-bug', label: 'Submit Bug', icon: 'plus' },
  { to: '/bugs', label: 'Bug History', icon: 'list' },
  { to: '/knowledge-base', label: 'Knowledge Base', icon: 'book' },
  { to: '/analytics', label: 'Analytics', icon: 'chart' },
  { to: '/settings', label: 'Settings', icon: 'gear' },
]

const ADMIN_NAV_ITEM = { to: '/admin', label: 'Admin Panel', icon: 'shield' }

const ICONS = {
  grid: (
    <path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z" />
  ),
  plus: <path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />,
  list: (
    <path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
  ),
  chart: (
    <path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M4 19V9m6 10V5m6 14v-7m6 7V3" />
  ),
  book: (
    <path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 4.5A2.5 2.5 0 0 1 6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15Z" />
  ),
  gear: (
    <path
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-3a8 8 0 0 0-.15-1.53l1.9-1.5-2-3.46-2.24.9a8 8 0 0 0-1.32-.77L15.8 3h-4l-.4 2.34a8 8 0 0 0-1.32.77l-2.24-.9-2 3.46 1.9 1.5A8 8 0 0 0 4 12c0 .52.05 1.03.15 1.53l-1.9 1.5 2 3.46 2.24-.9c.4.3.85.56 1.32.77L8.2 21h4l.4-2.34c.47-.2.92-.47 1.32-.77l2.24.9 2-3.46-1.9-1.5c.1-.5.15-1.01.15-1.53Z"
    />
  ),
  shield: (
    <path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3Z" />
  ),
}

export default function Sidebar() {
  const { user } = useAuth()
  const navItems = user?.role === 'Admin' ? [...NAV_ITEMS, ADMIN_NAV_ITEM] : NAV_ITEMS

  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-overlay/5 bg-surface/60 backdrop-blur-sm">
      <div className="px-6 py-6 border-b border-overlay/5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-signal-500/15 ring-1 ring-signal-500/30">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-5 w-5 text-signal-400">
              <path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M12 2 2 7l10 5 10-5-10-5ZM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <div className="leading-tight">
            <p className="font-display text-sm font-semibold text-slate-50">Intelligent Bug</p>
            <p className="text-[11px] text-slate-500">Diagnosis Platform</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-signal-500/10 text-signal-400 ring-1 ring-signal-500/20'
                  : 'text-slate-400 hover:bg-overlay/5 hover:text-slate-200'
              }`
            }
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-4 w-4 shrink-0">
              {ICONS[item.icon]}
            </svg>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-overlay/5">
        <div className="rounded-lg bg-overlay/5 px-3 py-2.5 text-[11px] text-slate-500 leading-relaxed">
          Knowledge base grows with every resolved bug — duplicate detection and root-cause hints get sharper over
          time.
        </div>
      </div>
    </aside>
  )
}
