import React from 'react'
import s from './Card.module.css'

export function Card({ children, className = '', hover = true, style }) {
  return (
    <div className={`${s.card} ${hover ? s.hover : ''} ${className}`} style={style}>
      {children}
    </div>
  )
}

export function CardHeader({ title, sub, right }) {
  return (
    <div className={s.header}>
      <div>
        <div className={s.title}>{title}</div>
        {sub && <div className={s.sub}>{sub}</div>}
      </div>
      {right && <div>{right}</div>}
    </div>
  )
}

export function CardBody({ children, className = '' }) {
  return <div className={`${s.body} ${className}`}>{children}</div>
}
