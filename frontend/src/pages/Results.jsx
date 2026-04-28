import React, { useState } from 'react'
import { Database, Zap, Target, Cpu, Download, Info } from 'lucide-react'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, PieChart, Pie, Cell, RadialBarChart, RadialBar
} from 'recharts'
import { Card, CardHeader, CardBody } from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import MetricCard from '../components/MetricCard.jsx'
import Tag from '../components/Tag.jsx'
import s from './Results.module.css'

const COLORS = { FP32: '#4e7fff', FP16: '#a78bfa', INT8: '#06b6d4', INT4: '#fbbf24' }

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className={s.tooltip}>
      <div className={s.tooltipLabel}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, fontSize: 11, fontFamily: 'var(--font-mono)' }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(1) : p.value}
        </div>
      ))}
    </div>
  )
}

export default function Results({ ctx }) {
  const { results, analysis, job, setPage } = ctx
  const [chartTab, setChartTab] = useState('bar')

  if (!results) {
    return (
      <div className={s.page}>
        <div className={s.emptyState}>
          <Info size={36} className={s.emptyIcon} />
          <div className={s.emptyTitle}>No results yet</div>
          <div className={s.emptySub}>Run Analysis → Optimize to generate results.</div>
          <Button onClick={() => setPage('analysis')} style={{ marginTop: 16 }}>Go to Analysis</Button>
        </div>
      </div>
    )
  }

  const m = results.metrics
  const dist = m.precision_distribution || {}
  const timeline = results.metrics.inference_timeline || []

  // Bar chart data
  const barData = [
    { name: 'Memory (MB)', FP32: m.original_size_mb, Optimized: m.optimized_size_mb },
    { name: 'Size Ratio', FP32: m.compression_ratio, Optimized: 1 },
    { name: 'Avg Bits', FP32: 32, Optimized: m.avg_bits },
  ]

  const compData = [
    { metric: 'Memory', fp32: 100, mixed: 62, quantized: Math.round(100 / m.memory_reduction_x) },
    { metric: 'Speed', fp32: 100, mixed: 150, quantized: Math.round(m.latency_speedup_x * 100) },
    { metric: 'Energy', fp32: 100, mixed: 72, quantized: Math.round(100 - m.energy_saving_pct) },
  ]

  const pieData = Object.entries(dist).filter(([,v]) => v > 0).map(([k, v]) => ({ name: k, value: v }))

  const PIPELINE_STEPS = [
    { label: 'Model Input', icon: '📥', done: true },
    { label: 'Sensitivity\nAnalysis', icon: '🔬', done: true },
    { label: 'Precision\nAssignment', icon: '⚖️', done: true },
    { label: 'Quantization', icon: '🏋️', done: true },
    { label: 'Optimized\nModel', icon: '🚀', done: true },
  ]

  return (
    <div className={s.page}>
      <div className={s.topRow}>
        <div>
          <h2 className={s.title}>Optimization Results</h2>
          <div className={s.sub}>// {job?.filename} · optimized in {m.optimization_time_s}s</div>
        </div>
        <Button variant="secondary">
          <Download size={13} /> Export Report
        </Button>
      </div>

      {/* Key metrics */}
      <div className={s.metrics4}>
        <MetricCard label="Memory Reduction" value={`${m.memory_reduction_x}×`}
          sub={`${m.original_size_mb} MB → ${m.optimized_size_mb} MB`} color="#4e7fff" icon={Database} />
        <MetricCard label="Latency Speedup" value={`${m.latency_speedup_x}×`}
          sub={`${m.benchmark.fp32_inference_ms}ms → ${m.benchmark.optimized_inference_ms}ms`} color="#a78bfa" icon={Zap} />
        <MetricCard label="Energy Savings" value={`${m.energy_saving_pct}%`}
          sub="avg power reduction" color="#06b6d4" icon={Cpu} />
        <MetricCard label="Accuracy Drop" value={`${m.accuracy_drop_pct}%`}
          sub="simulated on validation set" color="#4ade80" icon={Target} />
      </div>

      {/* Pipeline completed */}
      <Card>
        <CardHeader title="Pipeline Complete" sub="All optimization stages finished successfully" />
        <CardBody>
          <div className={s.pipeline}>
            {PIPELINE_STEPS.map((step, i) => (
              <React.Fragment key={i}>
                <div className={`${s.pipeStep} ${step.done ? s.done : ''}`}>
                  <div className={s.pipeIcon}>{step.icon}</div>
                  <div className={s.pipeLabel} style={{ whiteSpace: 'pre', textAlign: 'center' }}>{step.label}</div>
                  <div className={s.pipeDone}>✓ done</div>
                </div>
                {i < PIPELINE_STEPS.length - 1 && <div className={s.pipeArrow}>→</div>}
              </React.Fragment>
            ))}
          </div>
        </CardBody>
      </Card>

      {/* Charts row */}
      <div className={s.chartsRow}>
        {/* Bar comparison */}
        <Card>
          <CardHeader
            title="Performance Comparison"
            sub="FP32 vs Mixed vs Quantized (% of baseline)"
            right={
              <div className={s.tabRow}>
                {['bar', 'line'].map(t => (
                  <button key={t} className={`${s.tab} ${chartTab === t ? s.tabActive : ''}`} onClick={() => setChartTab(t)}>
                    {t === 'bar' ? 'Bar' : 'Line'}
                  </button>
                ))}
              </div>
            }
          />
          <CardBody>
            <ResponsiveContainer width="100%" height={240}>
              {chartTab === 'bar' ? (
                <BarChart data={compData} barSize={22}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(82,130,255,0.07)" />
                  <XAxis dataKey="metric" tick={{ fill: '#7a8ab5', fontSize: 11, fontFamily: 'Syne' }} axisLine={{ stroke: 'rgba(82,130,255,0.1)' }} />
                  <YAxis tick={{ fill: '#7a8ab5', fontSize: 10, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: 'rgba(82,130,255,0.1)' }} unit="%" />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'Syne', color: '#7a8ab5' }} />
                  <Bar dataKey="fp32" name="FP32" fill="#4e7fff" fillOpacity={0.75} radius={[4,4,0,0]} />
                  <Bar dataKey="mixed" name="Mixed" fill="#a78bfa" fillOpacity={0.75} radius={[4,4,0,0]} />
                  <Bar dataKey="quantized" name="Quantized" fill="#06b6d4" fillOpacity={0.75} radius={[4,4,0,0]} />
                </BarChart>
              ) : (
                <LineChart data={timeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(82,130,255,0.07)" />
                  <XAxis dataKey="step" tick={{ fill: '#7a8ab5', fontSize: 10 }} axisLine={{ stroke: 'rgba(82,130,255,0.1)' }} />
                  <YAxis tick={{ fill: '#7a8ab5', fontSize: 10, fontFamily: 'JetBrains Mono' }} axisLine={{ stroke: 'rgba(82,130,255,0.1)' }} unit="ms" />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'Syne', color: '#7a8ab5' }} />
                  <Line type="monotone" dataKey="fp32" name="FP32" stroke="#4e7fff" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="optimized" name="Optimized" stroke="#06b6d4" strokeWidth={2} dot={false} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </CardBody>
        </Card>

        {/* Pie chart */}
        <Card>
          <CardHeader title="Precision Distribution" sub="Layers by assigned precision" />
          <CardBody>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={{ stroke: 'var(--text3)' }}>
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={COLORS[entry.name] || '#4e7fff'} fillOpacity={0.8} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className={s.pieLabels}>
              {pieData.map(({ name, value }) => (
                <div key={name} className={s.pieLabelItem}>
                  <Tag label={name} />
                  <span className={s.pieCount}>{value} layers</span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Summary table + export */}
      <div className={s.bottomRow}>
        <Card>
          <CardHeader title="Detailed Metrics" sub="Full optimization report" />
          <CardBody>
            <table className={s.metricTable}>
              <tbody>
                {[
                  ['Original Size', `${m.original_size_mb} MB`, ''],
                  ['Optimized Size', `${m.optimized_size_mb} MB`, ''],
                  ['Compression Ratio', `${m.compression_ratio}×`, ''],
                  ['Avg Precision Bits', `${m.avg_bits} bits`, '(vs 32 FP32)'],
                  ['Memory Reduction', `${m.memory_reduction_x}×`, ''],
                  ['Latency Speedup', `${m.latency_speedup_x}×`, ''],
                  ['FP32 Inference', `${m.benchmark.fp32_inference_ms} ms`, ''],
                  ['Optimized Inference', `${m.benchmark.optimized_inference_ms} ms`, ''],
                  ['Energy Saving', `${m.energy_saving_pct}%`, ''],
                  ['Accuracy Drop', `${m.accuracy_drop_pct}%`, '(simulated)'],
                  ['Optimization Time', `${m.optimization_time_s}s`, ''],
                ].map(([k, v, note]) => (
                  <tr key={k} className={s.mRow}>
                    <td className={s.mKey}>{k}</td>
                    <td className={s.mVal}>{v}</td>
                    {note && <td className={s.mNote}>{note}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Export Artifacts" sub="Download optimized model outputs" />
          <CardBody>
            {[
              { label: 'Optimized Model (.pt)', size: `${m.optimized_size_mb} MB`, icon: '⚡' },
              { label: 'ONNX Export', size: `${(m.optimized_size_mb * 0.98).toFixed(2)} MB`, icon: '📦' },
              { label: 'TensorRT Plan', size: `${(m.optimized_size_mb * 0.91).toFixed(2)} MB`, icon: '🚀' },
              { label: 'Analysis Report (JSON)', size: '0.12 MB', icon: '📄' },
              { label: 'Layer Config (CSV)', size: '0.02 MB', icon: '📊' },
            ].map((f, i) => (
              <div key={i} className={s.exportRow}>
                <div className={s.exportInfo}>
                  <span className={s.exportIcon}>{f.icon}</span>
                  <div>
                    <div className={s.exportLabel}>{f.label}</div>
                    <div className={s.exportSize}>{f.size}</div>
                  </div>
                </div>
                <Button variant="ghost" style={{ padding: '6px 12px', fontSize: 11 }}>
                  <Download size={11} /> Save
                </Button>
              </div>
            ))}
            <Button style={{ width: '100%', justifyContent: 'center', marginTop: 16 }}>
              <Zap size={13} /> Deploy to Inference Server
            </Button>
          </CardBody>
        </Card>
      </div>
    </div>
  )
}
