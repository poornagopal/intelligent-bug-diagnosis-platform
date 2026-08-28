import React, { useCallback, useEffect, useState } from 'react'
import client from '../api/client'
import { useAuth } from '../context/AuthContext.jsx'

const ASSIGNABLE_ROLES = ['Admin', 'Team Lead', 'Developer', 'QA Engineer', 'Engineering Manager']

export default function AdminPanel() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busyUserId, setBusyUserId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await client.get('/admin/users', { params: { page: 1, page_size: 100 } })
      setUsers(data.items)
      setTotal(data.total)
    } catch (err) {
      setError(err.response?.status === 403 ? 'You need Admin access to view this page.' : 'Could not load users.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const changeRole = async (userId, role) => {
    setBusyUserId(userId)
    setError(null)
    try {
      await client.patch(`/admin/users/${userId}/role`, { role })
      await load()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not update that user\'s role.')
    } finally {
      setBusyUserId(null)
    }
  }

  const removeUser = async (userId, name) => {
    if (!window.confirm(`Remove ${name}? Their reported bugs will be deleted; bugs they're only assigned to will be unassigned.`)) {
      return
    }
    setBusyUserId(userId)
    setError(null)
    try {
      await client.delete(`/admin/users/${userId}`)
      await load()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not remove that user.')
    } finally {
      setBusyUserId(null)
    }
  }

  if (loading) {
    return <div className="text-sm text-slate-500 py-10 text-center">Loading users…</div>
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-500">
        {total} user{total === 1 ? '' : 's'}. Promote/demote roles or remove an account. You can't change your own
        role or remove yourself here — ask another Admin.
      </p>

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
                <th className="px-5 py-3 font-medium">User</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Bugs reported</th>
                <th className="px-5 py-3 font-medium">Bugs assigned</th>
                <th className="px-5 py-3 font-medium">Joined</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-overlay/5">
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id
                const busy = busyUserId === u.id
                return (
                  <tr key={u.id} className="hover:bg-overlay/[0.03] transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="text-slate-200 font-medium">{u.full_name}{isSelf && <span className="text-slate-500 text-xs"> (you)</span>}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        className="input-field w-auto py-1.5 text-xs"
                        value={u.role}
                        disabled={isSelf || busy}
                        onChange={(e) => changeRole(u.id, e.target.value)}
                      >
                        {ASSIGNABLE_ROLES.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">{u.bugs_reported}</td>
                    <td className="px-5 py-3.5 text-slate-400">{u.bugs_assigned}</td>
                    <td className="px-5 py-3.5 text-slate-500 text-xs">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        className="text-xs text-alert-critical hover:text-alert-critical/80 disabled:opacity-40"
                        disabled={isSelf || busy}
                        onClick={() => removeUser(u.id, u.full_name)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
