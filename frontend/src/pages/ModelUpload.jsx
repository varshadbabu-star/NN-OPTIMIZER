import React, { useState, useRef } from 'react'
import { Upload, FileCheck, AlertCircle, ChevronRight } from 'lucide-react'
import { Card, CardHeader, CardBody } from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import ProgressBar from '../components/ProgressBar.jsx'
import { uploadModel } from '../api/client.js'
import s from './ModelUpload.module.css'

const MODELS = ['ResNet-50', 'BERT-Base', 'MobileNetV3', 'EfficientNet-B4', 'GPT-2 Small', 'Custom Upload']
const DATASETS = ['ImageNet', 'CIFAR-10', 'CIFAR-100', 'MS-COCO', 'Custom']
const TARGETS = ['Balanced (Speed + Accuracy)', 'Max Compression', 'Max Accuracy', 'Energy Efficient']
const HARDWARE = ['NVIDIA A100', 'NVIDIA V100', 'NVIDIA RTX 4090', 'Intel Xeon', 'Apple M2', 'ARM Cortex-M']

export default function ModelUpload({ ctx }) {
  const [file, setFile] = useState(null)
  const [uploadPct, setUploadPct] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [dataset, setDataset] = useState('ImageNet')
  const [target, setTarget] = useState(TARGETS[0])
  const [hw, setHw] = useState(HARDWARE[0])
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef()

  const handleFile = (f) => {
    const ok = ['.pt', '.pth', '.onnx'].some(ext => f.name.endsWith(ext))
    if (!ok) { setError('Only .pt, .pth, .onnx files are supported.'); return }
    setFile(f)
    setError('')
  }

  const onDrop = (e) => {
    e.preventDefault(); setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  const onSubmit = async () => {
    if (!file) { setError('Please select a model file.'); return }
    setUploading(true); setError('')
    try {
      const { data } = await uploadModel(file, setUploadPct)
      ctx.setJob({ ...data, status: 'uploaded' })
      ctx.setAnalysis(null); ctx.setResults(null)
      ctx.setPage('analysis')
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || 'Upload failed.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className={s.page}>
      <div className={s.header}>
        <h2 className={s.title}>Model Upload</h2>
        <div className={s.sub}>// configure model source and optimization parameters</div>
      </div>

      <div className={s.grid}>
        {/* Left col */}
        <div className={s.col}>
          <Card>
            <CardHeader title="Model File" sub="Upload .pt / .pth / .onnx" />
            <CardBody>
              <div
                className={`${s.dropzone} ${dragOver ? s.dragOver : ''} ${file ? s.hasFile : ''}`}
                onClick={() => inputRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
              >
                <input ref={inputRef} type="file" accept=".pt,.pth,.onnx" hidden onChange={e => handleFile(e.target.files[0])} />
                {file ? (
                  <>
                    <FileCheck size={36} className={s.dropIconDone} />
                    <div className={s.fileName}>{file.name}</div>
                    <div className={s.fileSize}>{(file.size / 1024 / 1024).toFixed(2)} MB</div>
                    <div className={s.changeHint}>Click to change</div>
                  </>
                ) : (
                  <>
                    <Upload size={36} className={s.dropIcon} />
                    <div className={s.dropTitle}>Drop model file here</div>
                    <div className={s.dropSub}>.pt · .pth · .onnx</div>
                    <Button variant="ghost" style={{ marginTop: 14, fontSize: 11, padding: '7px 14px' }}>Browse Files</Button>
                  </>
                )}
              </div>

              {uploading && (
                <div className={s.uploadProgress}>
                  <ProgressBar value={uploadPct} showLabel label="Uploading…" />
                </div>
              )}

              {error && (
                <div className={s.error}>
                  <AlertCircle size={13} /> {error}
                </div>
              )}
            </CardBody>
          </Card>

          {/* Precision Policy */}
          <Card>
            <CardHeader title="Precision Policy" sub="Default assignments per sensitivity tier" />
            <CardBody>
              {[
                { tier: 'High Sensitivity', default: 'FP32', color: '#f87171' },
                { tier: 'Medium Sensitivity', default: 'FP16', color: '#fbbf24' },
                { tier: 'Low Sensitivity', default: 'INT8', color: '#4ade80' },
                { tier: 'Very Low Sensitivity', default: 'INT4', color: '#86efac' },
              ].map((r, i) => (
                <div key={i} className={s.policyRow}>
                  <span className={s.policyTier} style={{ color: r.color }}>{r.tier}</span>
                  <select className={s.select} style={{ width: 90 }} defaultValue={r.default}>
                    <option>FP32</option><option>FP16</option><option>INT8</option><option>INT4</option>
                  </select>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>

        {/* Right col */}
        <div className={s.col}>
          <Card>
            <CardHeader title="Training Configuration" sub="Dataset and optimization settings" />
            <CardBody>
              {[
                { label: 'Calibration Dataset', val: dataset, set: setDataset, opts: DATASETS },
                { label: 'Optimization Target', val: target, set: setTarget, opts: TARGETS },
                { label: 'Target Hardware', val: hw, set: setHw, opts: HARDWARE },
              ].map(({ label, val, set, opts }) => (
                <div key={label} className={s.formGroup}>
                  <label className={s.label}>{label}</label>
                  <select className={s.select} value={val} onChange={e => set(e.target.value)}>
                    {opts.map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
              ))}
              <div className={s.formGroup}>
                <label className={s.label}>Batch Size</label>
                <select className={s.select}>
                  {['8','16','32','64','128'].map(v => <option key={v}>{v}</option>)}
                </select>
              </div>
              <div className={s.formGroup}>
                <label className={s.label}>QAT Epochs</label>
                <select className={s.select}>
                  {['1','3','5','10','20'].map(v => <option key={v}>{v}</option>)}
                </select>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Advanced Options" sub="Fine-grained quantization controls" />
            <CardBody>
              {[
                { label: 'Observer Type', opts: ['MinMax', 'Percentile', 'Entropy'] },
                { label: 'Quantization Scheme', opts: ['Symmetric', 'Asymmetric'] },
                { label: 'Granularity', opts: ['Per-Tensor', 'Per-Channel'] },
                { label: 'Activation Precision', opts: ['FP32', 'FP16', 'INT8'] },
              ].map(({ label, opts }) => (
                <div key={label} className={s.formGroup}>
                  <label className={s.label}>{label}</label>
                  <select className={s.select}>{opts.map(o => <option key={o}>{o}</option>)}</select>
                </div>
              ))}
            </CardBody>
          </Card>

          <Button onClick={onSubmit} disabled={uploading || !file} style={{ width: '100%', justifyContent: 'center', padding: 14 }}>
            {uploading ? 'Uploading…' : <><ChevronRight size={15} /> Upload & Continue to Analysis</>}
          </Button>
        </div>
      </div>
    </div>
  )
}
