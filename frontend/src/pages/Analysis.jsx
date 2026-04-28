import React, { useState } from 'react'
import { Play, RefreshCw, AlertCircle, Info } from 'lucide-react'
import { Card, CardHeader, CardBody } from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import Tag from '../components/Tag.jsx'
import Spinner from '../components/Spinner.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import MetricCard from '../components/MetricCard.jsx'
import { analyzeModel, optimizeModel } from '../api/client.js'
import s from './Analysis.module.css'

const PRECISIONS = ['FP32', 'FP16', 'INT8', 'INT4']

const SENS_COLOR = { High: '#f87171', Medium: '#fbbf24', Low: '#4ade80', 'Very Low': '#86efac' }
const MEM_COLOR = (pct) => pct > 70 ? '#4ade80' : pct > 40 ? '#06b6d4' : pct > 0 ? '#a78bfa' : '#3d4f7a'

export default function Analysis({ ctx }) {
  const { job, analysis, setAnalysis, setResults, setPage } = ctx
  const [loading, setLoading] = useState(false)
  const [optimizing, setOptimizing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [layers, setLayers] = useState(null)
  const [sortKey, setSortKey] = useState('sensitivity_score')
  const [sortDir, setSortDir] = useState('desc')

  const handleAnalyze = async () => {
    if (!job) { setError('Upload a model first.'); return }
    setLoading(true); setProgress(0); setError('')
    const timer = setInterval(() => setProgress(p => Math.min(p + 3, 92)), 90)
    try {
      const { data } = await analyzeModel(job.job_id)
      clearInterval(timer); setProgress(100)
      setTimeout(() => setProgress(0), 600)
      setAnalysis(data.analysis)
      setLayers(data.analysis.layers.map(l => ({ ...l })))
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || 'Analysis failed.')
    } finally {
      clearInterval(timer); setLoading(false)
    }
  }

  const handleOptimize = async () => {
    if (!analysis) return
    setOptimizing(true); setError('')
    const overrides = layers.map(l => ({ layer_name: l.name, precision: l.precision }))
    try {
      const { data } = await optimizeModel(job.job_id, overrides)
      setResults(data.results)
      setPage('results')
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || 'Optimization failed.')
    } finally {
      setOptimizing(false)
    }
  }

  const updatePrecision = (idx, val) => {
    setLayers(prev => prev.map((l, i) => i === idx ? {
      ...l, precision: val,
      mem_saved_pct: { FP32: 0, FP16: 50, INT8: 75, INT4: 87 }[val] ?? 0
    } : l))
  }

  const sorted = layers ? [...layers].sort((a, b) => {
    const av = a[sortKey], bv = b[sortKey]
    const dir = sortDir === 'asc' ? 1 : -1
    return typeof av === 'number' ? (av - bv) * dir : String(av).localeCompare(String(bv)) * dir
  }) : []

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const summary = analysis?.summary || {}
  const counts = summary.precision_counts || {}

  return (
    <div className={s.page}>
      <div className={s.topRow}>
        <div>
          <h2 className={s.title}>Sensitivity Analysis</h2>
          <div className={s.sub}>
            // {job ? `${job.filename} · ${job.size_mb} MB` : 'no model loaded'}
          </div>
        </div>
        <div className={s.topActions}>
          <Button variant="secondary" onClick={handleAnalyze} disabled={!job || loading || optimizing}>
            {loading ? <><RefreshCw size={13} className={s.spin} /> Analyzing…</> : <><Play size={13} /> Run Analysis</>}
          </Button>
          <Button onClick={handleOptimize} disabled={!analysis || loading || optimizing}>
            {optimizing ? <><RefreshCw size={13} className={s.spin} /> Optimizing…</> : '⚡ Optimize Model'}
          </Button>
        </div>
      </div>

      {error && (
        <div className={s.errorBox}>
          <AlertCircle size={14} /> {error}
        </div>
      )}

      {!job && (
        <div className={s.emptyState}>
          <Info size={32} className={s.emptyIcon} />
          <div className={s.emptyTitle}>No model loaded</div>
          <div className={s.emptySub}>Go to Model Upload and upload a .pt or .onnx file first.</div>
          <Button onClick={() => setPage('upload')} style={{ marginTop: 16 }}>Upload Model</Button>
        </div>
      )}

      {loading && (
        <Card>
          <CardBody>
            <div className={s.loadingWrap}>
              <Spinner size={40} label="Running layer-wise sensitivity analysis…" />
              <ProgressBar value={progress} height={5} showLabel label="Progress" style={{ maxWidth: 400 }} />
              <div className={s.loadingSteps}>
                {['Loading model weights', 'Computing L2 norms', 'Measuring weight variance', 'Scoring kurtosis', 'Assigning precision'].map((step, i) => (
                  <div key={i} className={s.loadStep} style={{ opacity: progress > i * 20 ? 1 : 0.3 }}>
                    <span className={s.loadDot} style={{ background: progress > i * 20 ? '#4ade80' : 'var(--text3)' }} />
                    {step}
                  </div>
                ))}
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {analysis && !loading && (
        <>
          {/* Summary cards */}
          <div className={s.summaryGrid}>
            <MetricCard label="Total Layers" value={summary.total_layers || 0} color="#4e7fff" />
            <MetricCard label="High Sensitivity" value={summary.high_sensitivity || 0} sub="→ FP32" color="#f87171" />
            <MetricCard label="Med Sensitivity" value={summary.medium_sensitivity || 0} sub="→ FP16" color="#fbbf24" />
            <MetricCard label="Low Sensitivity" value={summary.low_sensitivity || 0} sub="→ INT8/INT4" color="#4ade80" />
          </div>

          {/* Precision count badges */}
          <div className={s.countRow}>
            {PRECISIONS.map(p => (
              <div key={p} className={s.countBadge}>
                <Tag label={p} />
                <span className={s.countNum}>{counts[p] || 0} layers</span>
              </div>
            ))}
          </div>

          {/* Layer table */}
          <Card>
            <CardHeader
              title="Layer Precision Table"
              sub={`${sorted.length} layers · click column header to sort · precision dropdowns are editable`}
              right={
                <select className={s.sortSelect} value={sortKey} onChange={e => { setSortKey(e.target.value); setSortDir('desc') }}>
                  <option value="sensitivity_score">Sort: Score</option>
                  <option value="name">Sort: Name</option>
                  <option value="type">Sort: Type</option>
                </select>
              }
            />
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th onClick={() => toggleSort('name')} className={s.sortable}>Layer Name {sortKey === 'name' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</th>
                    <th>Type</th>
                    <th>Params</th>
                    <th onClick={() => toggleSort('sensitivity_score')} className={s.sortable}>Score {sortKey === 'sensitivity_score' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</th>
                    <th>Sensitivity</th>
                    <th>Precision</th>
                    <th>Mem Saved</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((row, i) => (
                    <tr key={row.name + i}>
                      <td className={s.idx}>{String(i + 1).padStart(2, '0')}</td>
                      <td className={s.layerName}>{row.name}</td>
                      <td><span className={s.typeTag}>{row.type}</span></td>
                      <td className={s.mono}>{row.params}</td>
                      <td>
                        <div className={s.scoreWrap}>
                          <div className={s.scoreMini}>
                            <div style={{ width: `${(row.sensitivity_score * 100).toFixed(0)}%`, background: SENS_COLOR[row.sensitivity] || '#4e7fff', height: '100%', borderRadius: 100 }} />
                          </div>
                          <span className={s.mono} style={{ fontSize: 10, color: SENS_COLOR[row.sensitivity] }}>{row.sensitivity_score.toFixed(3)}</span>
                        </div>
                      </td>
                      <td><Tag label={row.sensitivity} /></td>
                      <td>
                        <select
                          className={s.precSelect}
                          value={row.precision}
                          onChange={e => updatePrecision(sorted.indexOf(row), e.target.value)}
                        >
                          {PRECISIONS.map(p => <option key={p}>{p}</option>)}
                        </select>
                      </td>
                      <td>
                        <div className={s.memWrap}>
                          <div className={s.memBar}>
                            <div style={{ width: `${row.mem_saved_pct}%`, background: MEM_COLOR(row.mem_saved_pct), height: '100%', borderRadius: 100 }} />
                          </div>
                          <span className={s.mono} style={{ fontSize: 10 }}>{row.mem_saved_pct}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className={s.optimizeRow}>
            <div className={s.optimizeNote}>
              <Info size={13} /> Edit any precision in the table above, then click Optimize to apply.
            </div>
            <Button onClick={handleOptimize} disabled={optimizing} style={{ minWidth: 200, justifyContent: 'center' }}>
              {optimizing ? <><RefreshCw size={13} className={s.spin} /> Applying quantization…</> : '⚡ Optimize & View Results'}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
