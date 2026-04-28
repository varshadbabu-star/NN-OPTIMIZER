import React from 'react'
import s from './Tag.module.css'

const MAP = {
  FP32: 'fp32', FP16: 'fp16', INT8: 'int8', INT4: 'int4',
  High: 'high', 'Very Low': 'vlow', Medium: 'mid', Low: 'low',
  uploaded: 'low', analyzed: 'int8', optimized: 'fp32', error: 'high', analyzing: 'mid', optimizing: 'mid',
}

export default function Tag({ label }) {
  const cls = MAP[label] || 'fp32'
  return <span className={`${s.tag} ${s[cls]}`}>{label}</span>
}
