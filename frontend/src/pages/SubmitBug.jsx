import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import client from '../api/client'

const SEVERITIES = ['Critical', 'High', 'Medium', 'Low']
const PRIORITIES = ['P0', 'P1', 'P2', 'P3']
const CATEGORIES = ['Frontend', 'Backend', 'Database', 'Infra', 'API', 'Mobile', 'Other']

export default function SubmitBug() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '',
    description: '',
    stack_trace: '',
    category: 'Backend',
    module: '',
    project: '',
    severity: 'Medium',
    priority: 'P2',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        module: form.module.trim() || undefined,
        project: form.project.trim() || undefined,
      }
      const { data } = await client.post('/bugs', payload)
      navigate(`/bugs/${data.id}`)
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not submit the bug. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <p className="text-sm text-slate-500">
          Submit a bug report, error log, or stack trace. Once the AI analysis pipeline is enabled, each report will
          be automatically triaged, matched against past incidents, and paired with a suggested fix.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-alert-critical/10 border border-alert-critical/30 px-4 py-3 text-sm text-alert-critical">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="panel p-6 space-y-5">
        <div>
          <label className="label" htmlFor="title">Bug title</label>
          <input
            id="title"
            required
            className="input-field"
            placeholder="e.g. Checkout crashes on empty cart"
            value={form.title}
            onChange={update('title')}
          />
        </div>

        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea
            id="description"
            required
            rows={4}
            className="input-field resize-none"
            placeholder="What happened? What did you expect instead? Steps to reproduce, if known."
            value={form.description}
            onChange={update('description')}
          />
        </div>

        <div>
          <label className="label" htmlFor="stack_trace">Stack trace / error log (optional)</label>
          <textarea
            id="stack_trace"
            rows={6}
            className="input-field resize-none font-mono text-xs"
            placeholder={'TypeError: Cannot read properties of null\n  at Checkout.jsx:42:18'}
            value={form.stack_trace}
            onChange={update('stack_trace')}
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="project">Project (optional)</label>
            <input
              id="project"
              className="input-field"
              placeholder="e.g. Storefront"
              value={form.project}
              onChange={update('project')}
            />
          </div>
          <div>
            <label className="label" htmlFor="module">Module (optional)</label>
            <input
              id="module"
              className="input-field"
              placeholder="e.g. checkout"
              value={form.module}
              onChange={update('module')}
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="label" htmlFor="category">Category</label>
            <select id="category" className="input-field" value={form.category} onChange={update('category')}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="severity">Severity</label>
            <select id="severity" className="input-field" value={form.severity} onChange={update('severity')}>
              {SEVERITIES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="priority">Priority</label>
            <select id="priority" className="input-field" value={form.priority} onChange={update('priority')}>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Submitting…' : 'Submit bug report'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigate('/dashboard')}
            disabled={submitting}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
