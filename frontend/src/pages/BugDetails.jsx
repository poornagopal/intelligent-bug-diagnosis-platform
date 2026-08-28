import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import client from '../api/client'
import SeverityBadge from '../components/SeverityBadge.jsx'
import StatusBadge from '../components/StatusBadge.jsx'

const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed']

const EVENT_LABELS = {
  created: 'Bug reported',
  status_changed: 'Status changed',
  resolution_notes_updated: 'Resolution notes updated',
  stack_trace_updated: 'Stack trace updated',
  comment_added: 'Comment added',
  attachment_added: 'Attachment added',
  ai_analysis_run: 'AI analysis run',
}

export default function BugDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [bug, setBug] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [resolutionNotes, setResolutionNotes] = useState('')
  const [savingStatus, setSavingStatus] = useState(false)

  const [commentBody, setCommentBody] = useState('')
  const [postingComment, setPostingComment] = useState(false)

  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState(null)

  const [analyzing, setAnalyzing] = useState(false)
  const [analysisError, setAnalysisError] = useState(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const { data } = await client.get(`/bugs/${id}`)
      setBug(data)
      setResolutionNotes(data.resolution_notes || '')
    } catch (err) {
      setError('Bug not found, or you no longer have access to it.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const updateBug = async (patch) => {
    setSavingStatus(true)
    try {
      await client.patch(`/bugs/${id}`, patch)
      await load()
    } catch (err) {
      setError('Could not update this bug.')
    } finally {
      setSavingStatus(false)
    }
  }

  const submitComment = async (e) => {
    e.preventDefault()
    if (!commentBody.trim()) return
    setPostingComment(true)
    try {
      await client.post(`/bugs/${id}/comments`, { body: commentBody })
      setCommentBody('')
      await load()
    } catch (err) {
      setError('Could not post your comment.')
    } finally {
      setPostingComment(false)
    }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setUploadError(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      await client.post(`/bugs/${id}/attachments`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      await load()
    } catch (err) {
      setUploadError(err.response?.data?.detail || 'Could not upload this file.')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const [applyingOcrId, setApplyingOcrId] = useState(null)
  const [ocrDrafts, setOcrDrafts] = useState({}) // attachment.id -> editable draft text

  const applyOcrText = async (attachment) => {
    const draftText = ocrDrafts[attachment.id] ?? attachment.extracted_text
    setApplyingOcrId(attachment.id)
    try {
      const nextStackTrace = bug.stack_trace
        ? `${bug.stack_trace}\n\n${draftText}`
        : draftText
      await client.patch(`/bugs/${id}`, { stack_trace: nextStackTrace })
      await load()
    } catch (err) {
      setUploadError('Could not add that text to the stack trace.')
    } finally {
      setApplyingOcrId(null)
    }
  }

  const runAnalysis = async () => {
    setAnalyzing(true)
    setAnalysisError(null)
    try {
      await client.post(`/bugs/${id}/analyze`)
      await load()
    } catch (err) {
      setAnalysisError(err.response?.data?.detail || 'AI analysis failed. Please try again.')
    } finally {
      setAnalyzing(false)
    }
  }

  const [downloadingReport, setDownloadingReport] = useState(false)
  const [downloadError, setDownloadError] = useState(null)

  const downloadReport = async () => {
    setDownloadingReport(true)
    setDownloadError(null)
    try {
      const response = await client.get(`/bugs/${id}/report`, { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `bug_${id}_report.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setDownloadError('Could not generate the PDF report. Please try again.')
    } finally {
      setDownloadingReport(false)
    }
  }

  if (loading) {
    return <div className="text-sm text-slate-500 py-10 text-center">Loading bug details…</div>
  }

  if (error && !bug) {
    return (
      <div className="panel p-8 text-center">
        <p className="text-sm text-alert-critical mb-4">{error}</p>
        <Link to="/bugs" className="btn-secondary inline-flex">Back to Bug History</Link>
      </div>
    )
  }

  const analysis = bug.analysis

  return (
    <div className="space-y-5 max-w-4xl">
      <button onClick={() => navigate(-1)} className="text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-3.5 w-3.5">
          <path strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="m15 18-6-6 6-6" />
        </svg>
        Back
      </button>

      {error && (
        <div className="rounded-lg bg-alert-critical/10 border border-alert-critical/30 px-4 py-3 text-sm text-alert-critical">
          {error}
        </div>
      )}

      <div className="panel p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <p className="text-xs text-slate-500 mb-1.5">
              Bug #{bug.id}
              {bug.project && <> · {bug.project}</>}
              {bug.module && <> / {bug.module}</>}
            </p>
            <h2 className="text-xl font-semibold text-slate-100">{bug.title}</h2>
          </div>
          <div className="flex items-center gap-2">
            <SeverityBadge severity={bug.severity} />
            <span className="badge bg-overlay/5 text-slate-300 ring-1 ring-overlay/10 font-mono">{bug.priority}</span>
            <StatusBadge status={bug.status} />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 text-xs text-slate-500 border-t border-overlay/5 pt-4">
          <p>Reported by <span className="text-slate-300">{bug.reporter.full_name}</span></p>
          <p>Category <span className="text-slate-300">{bug.category || 'Uncategorized'}</span></p>
          <p>Created <span className="text-slate-300">{new Date(bug.created_at).toLocaleString()}</span></p>
          <p>Last updated <span className="text-slate-300">{new Date(bug.updated_at).toLocaleString()}</span></p>
        </div>

        <div className="border-t border-overlay/5 pt-4 mt-4 flex items-center justify-between gap-3">
          {downloadError && <p className="text-xs text-alert-critical">{downloadError}</p>}
          <button
            onClick={downloadReport}
            disabled={downloadingReport}
            className="btn-secondary text-xs px-3 py-1.5 ml-auto"
          >
            {downloadingReport ? 'Generating PDF…' : '↓ Download PDF report'}
          </button>
        </div>
      </div>

      <div className="panel p-6">
        <h3 className="text-sm font-semibold text-slate-200 mb-2">Description</h3>
        <p className="text-sm text-slate-400 whitespace-pre-wrap leading-relaxed">{bug.description}</p>
      </div>

      {bug.stack_trace && (
        <div className="panel p-6">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">Stack trace / error log</h3>
          <pre className="rounded-lg bg-canvas/70 border border-overlay/5 px-4 py-3.5 text-xs font-mono text-slate-400 overflow-x-auto whitespace-pre-wrap">
{bug.stack_trace}
          </pre>
        </div>
      )}

      {/* ---------- AI Multi-Agent Analysis ---------- */}
      <div className="panel p-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-200">AI-powered analysis</h3>
          <button className="btn-primary text-xs px-3 py-1.5" onClick={runAnalysis} disabled={analyzing}>
            {analyzing ? 'Analyzing…' : analysis ? 'Re-run analysis' : 'Analyze with AI'}
          </button>
        </div>

        {analysisError && (
          <div className="mb-3 rounded-lg bg-alert-critical/10 border border-alert-critical/30 px-3.5 py-2.5 text-xs text-alert-critical">
            {analysisError}
          </div>
        )}

        {!analysis ? (
          <div className="rounded-lg border border-dashed border-overlay/10 px-4 py-6 text-center">
            <p className="text-sm text-slate-500">
              Run the 5-agent pipeline — Triage, Log Analysis, Duplicate Detection, Root Cause, and Remediation — to
              get structured, grounded guidance for this bug.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg bg-canvas/50 border border-overlay/5 p-4">
              <p className="label mb-2">Triage Agent</p>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <SeverityBadge severity={analysis.predicted_severity} />
                <span className="badge bg-overlay/5 text-slate-300 ring-1 ring-overlay/10 font-mono">
                  {analysis.predicted_priority}
                </span>
                <span className="badge bg-alert-medium/15 text-alert-medium ring-1 ring-alert-medium/30">
                  {analysis.predicted_category}
                </span>
                <span className="text-xs text-slate-500">{analysis.triage_confidence}% confidence</span>
              </div>
              {analysis.triage_reasoning && (
                <p className="text-xs text-slate-500">{analysis.triage_reasoning}</p>
              )}
            </div>

            <div className="rounded-lg bg-canvas/50 border border-overlay/5 p-4">
              <p className="label mb-2">Log Analysis Agent</p>
              {analysis.exception_type ? (
                <div className="text-xs text-slate-400 space-y-1">
                  <p><span className="text-slate-500">Exception:</span> <span className="font-mono text-slate-300">{analysis.exception_type}</span></p>
                  {analysis.failure_file && (
                    <p><span className="text-slate-500">Location:</span> <span className="font-mono text-slate-300">{analysis.failure_file}{analysis.failure_line ? `:${analysis.failure_line}` : ''}{analysis.failure_function ? ` in ${analysis.failure_function}()` : ''}</span></p>
                  )}
                  <p className="pt-1">{analysis.log_summary}</p>
                </div>
              ) : (
                <p className="text-xs text-slate-500">{analysis.log_summary}</p>
              )}
            </div>

            <div className="rounded-lg bg-canvas/50 border border-overlay/5 p-4">
              <p className="label mb-2">Duplicate Detection Agent</p>
              {analysis.duplicates.length === 0 ? (
                <p className="text-xs text-slate-500">No similar bugs found in the knowledge base yet.</p>
              ) : (
                <ul className="space-y-2">
                  {analysis.duplicates.map((d) => (
                    <li key={d.bug_id} className="flex items-center justify-between gap-3 text-xs">
                      <Link to={`/bugs/${d.bug_id}`} className="text-slate-300 hover:text-signal-400 truncate">
                        #{d.bug_id} — {d.title}
                      </Link>
                      <div className="flex items-center gap-2 shrink-0">
                        <StatusBadge status={d.status} />
                        <span className="text-slate-500 font-mono">{d.similarity.toFixed(0)}% similar</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-lg bg-canvas/50 border border-overlay/5 p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="label mb-0">Root Cause Agent</p>
                <span className="text-xs text-slate-500">{analysis.root_cause_confidence}% confidence</span>
              </div>
              <p className="text-xs text-slate-400 whitespace-pre-wrap leading-relaxed">{analysis.root_cause_text}</p>
            </div>

            <div className="rounded-lg bg-canvas/50 border border-overlay/5 p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="label mb-0">Remediation Agent</p>
                <span className="text-xs text-slate-500">est. {analysis.estimated_fix_time}</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">{analysis.suggested_fix}</p>
              {analysis.best_practices.length > 0 && (
                <div className="mb-2">
                  <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">Best practices</p>
                  <ul className="text-xs text-slate-400 list-disc list-inside space-y-0.5">
                    {analysis.best_practices.map((bp, i) => <li key={i}>{bp}</li>)}
                  </ul>
                </div>
              )}
              {analysis.prevention_tips.length > 0 && (
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">Prevention tips</p>
                  <ul className="text-xs text-slate-400 list-disc list-inside space-y-0.5">
                    {analysis.prevention_tips.map((tip, i) => <li key={i}>{tip}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="panel p-6 space-y-4">
        <h3 className="text-sm font-semibold text-slate-200">Manage this bug</h3>

        <div>
          <label className="label" htmlFor="status">Status</label>
          <div className="flex flex-wrap gap-2">
            {STATUSES.map((s) => (
              <button
                key={s}
                disabled={savingStatus || bug.status === s}
                onClick={() => updateBug({ status: s })}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  bug.status === s
                    ? 'bg-signal-500 text-ink-950'
                    : 'bg-overlay/5 text-slate-300 hover:bg-overlay/10 disabled:opacity-50'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="resolutionNotes">Resolution notes</label>
          <textarea
            id="resolutionNotes"
            rows={3}
            className="input-field resize-none"
            placeholder="What fixed it? Useful for future duplicate detection and root-cause matching."
            value={resolutionNotes}
            onChange={(e) => setResolutionNotes(e.target.value)}
          />
          <button
            className="btn-secondary mt-2"
            disabled={savingStatus}
            onClick={() => updateBug({ resolution_notes: resolutionNotes })}
          >
            Save notes
          </button>
        </div>
      </div>

      <div className="panel p-6">
        <h3 className="text-sm font-semibold text-slate-200 mb-3">Attachments</h3>
        {uploadError && (
          <div className="mb-3 rounded-lg bg-alert-critical/10 border border-alert-critical/30 px-3.5 py-2.5 text-xs text-alert-critical">
            {uploadError}
          </div>
        )}
        {bug.attachments.length === 0 ? (
          <p className="text-xs text-slate-500 mb-3">No files attached yet.</p>
        ) : (
          <ul className="space-y-2.5 mb-3">
            {bug.attachments.map((a) => (
              <li key={a.id}>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="truncate">{a.filename}</span>
                  <span className="text-slate-600 shrink-0 ml-2">{(a.size_bytes / 1024).toFixed(1)} KB</span>
                </div>
                {a.extracted_text && (
                  <div className="mt-1.5 rounded-lg bg-canvas/50 border border-overlay/5 px-3 py-2.5">
                    <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">
                      Text found in this image — OCR isn't perfect, review/fix it before adding
                    </p>
                    <textarea
                      className="input-field font-mono text-[11px] resize-none mb-2"
                      rows={Math.min(6, a.extracted_text.split('\n').length + 1)}
                      value={ocrDrafts[a.id] ?? a.extracted_text}
                      onChange={(e) => setOcrDrafts((prev) => ({ ...prev, [a.id]: e.target.value }))}
                    />
                    <button
                      className="text-[11px] font-semibold text-signal-400 hover:text-signal-300 disabled:opacity-50"
                      onClick={() => applyOcrText(a)}
                      disabled={applyingOcrId === a.id}
                    >
                      {applyingOcrId === a.id ? 'Adding…' : '+ Add to stack trace'}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        <label className="btn-secondary inline-flex cursor-pointer text-xs">
          {uploading ? 'Uploading…' : '+ Upload file'}
          <input
            type="file"
            className="hidden"
            accept=".txt,.log,.json,.xml,.csv,.png,.jpg,.jpeg,.zip"
            onChange={handleFileUpload}
            disabled={uploading}
          />
        </label>
        <p className="text-[11px] text-slate-600 mt-2">
          Accepted: txt, log, json, xml, csv, png, jpg, zip (max 20 MB). Screenshots are scanned for text
          automatically if OCR is available on the server.
        </p>
      </div>

      <div className="panel p-6">
        <h3 className="text-sm font-semibold text-slate-200 mb-3">Comments</h3>
        {bug.comments.length === 0 ? (
          <p className="text-xs text-slate-500 mb-4">No comments yet.</p>
        ) : (
          <ul className="space-y-3 mb-4">
            {bug.comments.map((c) => (
              <li key={c.id} className="text-sm">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-medium text-slate-200 text-xs">{c.author.full_name}</span>
                  <span className="text-[11px] text-slate-600">{new Date(c.created_at).toLocaleString()}</span>
                </div>
                <p className="text-slate-400 text-sm whitespace-pre-wrap">{c.body}</p>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={submitComment} className="flex items-start gap-2">
          <textarea
            rows={2}
            className="input-field resize-none flex-1"
            placeholder="Add a comment…"
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
          />
          <button type="submit" className="btn-primary" disabled={postingComment || !commentBody.trim()}>
            Post
          </button>
        </form>
      </div>

      <div className="panel p-6">
        <h3 className="text-sm font-semibold text-slate-200 mb-3">Timeline</h3>
        <ul className="space-y-3">
          {bug.events.map((e) => (
            <li key={e.id} className="flex gap-3 text-xs">
              <div className="h-1.5 w-1.5 rounded-full bg-signal-500/60 mt-1.5 shrink-0" />
              <div>
                <p className="text-slate-300">
                  {EVENT_LABELS[e.event_type] || e.event_type}
                  {e.actor && <span className="text-slate-500"> · {e.actor.full_name}</span>}
                </p>
                {e.detail && <p className="text-slate-500 mt-0.5">{e.detail}</p>}
                <p className="text-slate-600 mt-0.5">{new Date(e.created_at).toLocaleString()}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
