import React from 'react'
import s from './Button.module.css'

export default function Button({ children, variant = 'primary', disabled, onClick, className = '', style }) {
  return (
    <button
      className={`${s.btn} ${s[variant]} ${className}`}
      disabled={disabled}
      onClick={onClick}
      style={style}
    >
      {children}
    </button>
  )
}
