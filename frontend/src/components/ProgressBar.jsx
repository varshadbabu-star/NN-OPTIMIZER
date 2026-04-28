import React from 'react'
import s from './ProgressBar.module.css'

export default function ProgressBar({ value = 0, color, height = 4, showLabel = false, label }) {
  const bg = color || 'linear-gradient(90deg, var(--accent), var(--accent2))'
  return (
    <div className={s.wrap}>
      {(showLabel || label) && (
        <div className={s.labelRow}>
          {label && <span className={s.label}>{label}</span>}
          {showLabel && <span className={s.pct}>{value}%</span>}
        </div>
      )}
      <div className={s.track} style={{ height }}>
        <div className={s.fill} style={{ width: `${value}%`, background: bg, height }} />
      </div>
    </div>
  )
}
