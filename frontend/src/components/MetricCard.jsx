import React from 'react'
import s from './MetricCard.module.css'

export default function MetricCard({ label, value, sub, color = 'var(--accent)', icon: Icon }) {
  return (
    <div className={s.card} style={{ '--mc': color }}>
      <div className={s.glow} />
      {Icon && <div className={s.icon} style={{ color }}><Icon size={16} /></div>}
      <div className={s.label}>{label}</div>
      <div className={s.value} style={{ color }}>{value}</div>
      {sub && <div className={s.sub}>{sub}</div>}
    </div>
  )
}
