import React from 'react'
import s from './Spinner.module.css'
export default function Spinner({ size = 36, label }) {
  return (
    <div className={s.wrap}>
      <div className={s.spinner} style={{ width: size, height: size }} />
      {label && <div className={s.label}>{label}</div>}
    </div>
  )
}
