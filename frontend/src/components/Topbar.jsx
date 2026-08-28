import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useTheme } from '../context/ThemeContext.jsx'
import NotificationBell from './NotificationBell.jsx'

const TITLES = {
  '/dashboard': ['Dashboard', 'Overview of your team\u2019s bug activity'],
  '/submit-bug': ['Submit Bug', 'Report a new bug, error log, or stack trace'],
  '/bugs': ['Bug History', 'Every bug your team has logged'],
  '/knowledge-base': ['Knowledge Base', 'Resolved bugs and how they were fixed'],
  '/analytics': ['Analytics', 'Trends across severity, status, and category'],
  '/admin': ['Admin Panel', 'Manage users and roles'],
  '/settings': ['Settings', 'Manage your account and preferences'],
}

export default function Topbar() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const matched = Object.keys(TITLES).find((path) => location.pathname.startsWith(path))
  const [title, subtitle] = matched ? TITLES[matched] : ['', '']

  const initials = user?.full_name
    ? user.full_name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : 'U'

  return (
    <header className="flex items-center justify-between border-b border-overlay/5 bg-canvas/70 px-6 py-4 backdrop-blur-sm">
      <div>
        <h1 className="text-lg font-semibold leading-tight">{title}</h1>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={toggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-overlay/5 transition-colors"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-5 w-5 text-slate-400">
              <circle cx="12" cy="12" r="4" strokeWidth="1.6" />
              <path strokeWidth="1.6" strokeLinecap="round" d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-5 w-5 text-slate-500">
              <path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
            </svg>
          )}
        </button>
        <NotificationBell />
        <div className="relative">
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-overlay/5 transition-colors"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-signal-500/15 text-xs font-semibold text-signal-400 ring-1 ring-signal-500/30">
            {initials}
          </div>
          <div className="hidden sm:block text-left leading-tight">
            <p className="text-sm font-medium text-slate-200">{user?.full_name}</p>
            <p className="text-[11px] text-slate-500">{user?.role}</p>
          </div>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-4 w-4 text-slate-500">
            <path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {menuOpen && (
          <div
            className="absolute right-0 mt-2 w-44 bg-surface border border-overlay/10 rounded-xl shadow-panel py-1.5 z-20"
            onMouseLeave={() => setMenuOpen(false)}
          >
            <button
              onClick={() => {
                setMenuOpen(false)
                navigate('/settings')
              }}
              className="block w-full px-3.5 py-2 text-left text-sm text-slate-300 hover:bg-overlay/5"
            >
              Settings
            </button>
            <button
              onClick={() => {
                logout()
                navigate('/login')
              }}
              className="block w-full px-3.5 py-2 text-left text-sm text-alert-critical hover:bg-overlay/5"
            >
              Sign out
            </button>
          </div>
        )}
        </div>
      </div>
    </header>
  )
}
