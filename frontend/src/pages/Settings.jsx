import React, { useState } from 'react'
import client from '../api/client'
import { useAuth } from '../context/AuthContext.jsx'

// "Admin" isn't offered here — it's granted only by an existing Admin via
// the Admin Panel, never self-selected. If the current user already is an
// Admin, it's added to the list below so their own dropdown still shows
// their real role correctly instead of silently mismatching.
const SELF_SERVICE_ROLES = ['Developer', 'Team Lead', 'QA Engineer', 'Engineering Manager']

export default function Settings() {
  const { user, updateUser } = useAuth()
  const [fullName, setFullName] = useState(user?.full_name || '')
  const [role, setRole] = useState(user?.role || 'Developer')
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)
  const [error, setError] = useState(null)

  const [notifyEmail, setNotifyEmail] = useState(true)
  const [notifyCritical, setNotifyCritical] = useState(true)
  const [notifyDigest, setNotifyDigest] = useState(false)

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    setError(null)
    try {
      const payload = { full_name: fullName, role }
      if (password) payload.password = password
      const { data } = await client.put('/auth/me', payload)
      updateUser(data)
      setPassword('')
      setMessage('Profile updated.')
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not update your profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {message && (
        <div className="rounded-lg bg-signal-500/10 border border-signal-500/30 px-4 py-3 text-sm text-signal-400">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-alert-critical/10 border border-alert-critical/30 px-4 py-3 text-sm text-alert-critical">
          {error}
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="panel p-6 space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-slate-200">Profile</h3>
          <p className="text-xs text-slate-500 mt-0.5">Update your name, role, and password.</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="fullName">Full name</label>
            <input
              id="fullName"
              className="input-field"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" className="input-field opacity-60" value={user?.email || ''} disabled />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="role">Role</label>
            <select
              id="role"
              className="input-field"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={user?.role === 'Admin'}
            >
              {(user?.role === 'Admin' ? ['Admin', ...SELF_SERVICE_ROLES] : SELF_SERVICE_ROLES).map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            {user?.role === 'Admin' && (
              <p className="text-[11px] text-slate-600 mt-1.5">
                Admins can't change their own role here — ask another Admin to do it from the Admin Panel.
              </p>
            )}
          </div>
          <div>
            <label className="label" htmlFor="password">New password</label>
            <input
              id="password"
              type="password"
              className="input-field"
              placeholder="Leave blank to keep current password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </form>

      <div className="panel p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-200">Notifications</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Preview only — notification delivery isn't wired up in this build yet.
          </p>
        </div>

        <ToggleRow
          label="Email me about new bugs"
          description="Get notified when a teammate submits a bug report."
          checked={notifyEmail}
          onChange={setNotifyEmail}
        />
        <ToggleRow
          label="Critical severity alerts"
          description="Immediate alert when a bug is marked Critical."
          checked={notifyCritical}
          onChange={setNotifyCritical}
        />
        <ToggleRow
          label="Weekly digest"
          description="A Monday-morning summary of open and resolved bugs."
          checked={notifyDigest}
          onChange={setNotifyDigest}
        />
      </div>
    </div>
  )
}

function ToggleRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div>
        <p className="text-sm font-medium text-slate-200">{label}</p>
        <p className="text-xs text-slate-500 mt-0.5">{description}</p>
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-signal-500' : 'bg-overlay/10'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  )
}
