import React from 'react'
import { Cpu, Zap, Target, Database, ArrowRight } from 'lucide-react'
import MetricCard from '../components/MetricCard.jsx'
import { Card, CardHeader, CardBody } from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import s from './Dashboard.module.css'

const PIPELINE = [
  { label: 'Upload Model',        icon: '📦', desc: '.pt / .onnx' },
  { label: 'Sensitivity Analysis',icon: '🔬', desc: 'Layer scoring' },
  { label: 'Precision Assignment',icon: '⚖️', desc: 'FP32→INT4' },
  { label: 'QAT / Quantization',  icon: '🏋️', desc: 'Fine-tuning' },
  { label: 'Optimized Model',     icon: '🚀', desc: 'Export & deploy' },
]

const DIST = [
  { label: 'FP32', pct: 22, color: '#4e7fff', note: 'Critical, high-sensitivity' },
  { label: 'FP16', pct: 35, color: '#a78bfa', note: 'Mid-sensitivity layers' },
  { label: 'INT8', pct: 30, color: '#06b6d4', note: 'Low-sensitivity layers' },
  { label: 'INT4', pct: 13, color: '#fbbf24', note: 'Very low sensitivity' },
]

export default function Dashboard({ ctx }) {
  return (
    <div className={s.page}>
      {/* Hero */}
      <div className={s.hero}>
        <div className={s.heroTag}>Research Project · Mixed Precision Training + QAT</div>
        <h1 className={s.heroTitle}>
          Automatic <span className={s.grad}>Precision Allocation</span><br />
          for Deep Neural Networks
        </h1>
        <p className={s.heroDesc}>
          Upload any PyTorch or ONNX model. The pipeline analyzes each layer's quantization
          sensitivity, assigns optimal precision (FP32 → INT4), applies quantization-aware
          training, and exports a compressed model with full metrics.
        </p>
        <div className={s.heroActions}>
          <Button onClick={() => ctx.setPage('upload')}>
            <Database size={14} /> Upload Model
          </Button>
          <Button variant="secondary" onClick={() => ctx.setPage('analysis')}>
            <Zap size={14} /> Run Optimizer
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className={s.metrics}>
        <MetricCard label="Memory Reduction"   value="4–8×"  sub="vs FP32 baseline"      color="#4e7fff" icon={Database} />
        <MetricCard label="Speed Improvement"  value="2–4×"  sub="inference throughput"  color="#a78bfa" icon={Zap} />
        <MetricCard label="Accuracy Retention" value=">99%"  sub="<1% accuracy drop"     color="#06b6d4" icon={Target} />
        <MetricCard label="Energy Savings"     value="~65%"  sub="avg power reduction"   color="#22c55e" icon={Cpu} />
      </div>

      <div className={s.row2}>
        {/* Precision Distribution */}
        <Card>
          <CardHeader title="Precision Distribution" sub="ResNet-50 · auto-assigned (example)" />
          <CardBody>
            {DIST.map((d, i) => (
              <div key={i} className={s.distRow}>
                <ProgressBar
                  label={d.label}
                  value={d.pct * 3}
                  color={d.color}
                  showLabel
                  height={5}
                />
                <div className={s.distNote}>{d.note}</div>
              </div>
            ))}
          </CardBody>
        </Card>

        {/* Pipeline */}
        <Card>
          <CardHeader title="Optimization Pipeline" sub="End-to-end precision allocation flow" />
          <CardBody>
            <div className={s.pipeline}>
              {PIPELINE.map((step, i) => (
                <React.Fragment key={i}>
                  <div className={s.pipeStep}>
                    <div className={s.pipeIcon}>{step.icon}</div>
                    <div className={s.pipeLabel}>{step.label}</div>
                    <div className={s.pipeDesc}>{step.desc}</div>
                  </div>
                  {i < PIPELINE.length - 1 && (
                    <ArrowRight size={14} className={s.pipeArrow} />
                  )}
                </React.Fragment>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Quick Start */}
      <Card>
        <CardHeader title="Quick Start" sub="Get going in 3 steps" />
        <CardBody>
          <div className={s.steps}>
            {[
              { n: '01', title: 'Upload your model', desc: 'Drop a .pt, .pth, or .onnx file. The backend auto-detects architecture and framework.' },
              { n: '02', title: 'Run sensitivity analysis', desc: 'Each layer is scored by weight variance, kurtosis, and magnitude. High-sensitivity layers keep FP32.' },
              { n: '03', title: 'Optimize & export', desc: 'Override any precision assignment, apply quantization, and download your optimized model.' },
            ].map((step, i) => (
              <div key={i} className={s.step}>
                <div className={s.stepNum}>{step.n}</div>
                <div>
                  <div className={s.stepTitle}>{step.title}</div>
                  <div className={s.stepDesc}>{step.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  )
}
