import React from 'react'
import styles from './UI.module.css'

export function Card({ children, className = '', hover = true, style }) {
  return (
    <div className={`${styles.card} ${hover ? styles.hover : ''} ${className}`} style={style}>
      {children}
    </div>
  )
}

export function SectionCard({ title, subtitle, actions, children }) {
  return (
    <Card className={styles.sectionCard} hover={false}>
      <div className={styles.sectionHeader}>
        <div>
          <div className={styles.sectionTitle}>{title}</div>
          {subtitle && <div className={styles.sectionSub}>{subtitle}</div>}
        </div>
        {actions && <div className={styles.sectionActions}>{actions}</div>}
      </div>
      <div className={styles.sectionBody}>{children}</div>
    </Card>
  )
}

export function Button({ children, variant = 'primary', onClick, disabled, className = '', style, size = 'md' }) {
  return (
    <button
      className={`${styles.btn} ${styles[variant]} ${styles[`size-${size}`]} ${className}`}
      onClick={onClick}
      disabled={disabled}
      style={style}
    >
      {children}
    </button>
  )
}

export function Tag({ label, variant }) {
  return <span className={`${styles.tag} ${styles[`tag-${variant}`]}`}>{label}</span>
}

export function ProgressBar({ value, color, height = 4 }) {
  return (
    <div className={styles.progressTrack} style={{ height }}>
      <div
        className={styles.progressFill}
        style={{ width: `${Math.min(value, 100)}%`, background: color }}
      />
    </div>
  )
}

export function Spinner({ size = 36 }) {
  return (
    <div
      className={styles.spinner}
      style={{ width: size, height: size, borderWidth: size < 24 ? 2 : 3 }}
    />
  )
}

export function PageHeader({ title, subtitle }) {
  return (
    <div className={styles.pageHeader}>
      <h1 className={styles.pageTitle}>{title}</h1>
      {subtitle && <p className={styles.pageSub}>{subtitle}</p>}
    </div>
  )
}

export function MetricCard({ label, value, sub, color = 'var(--accent)', icon: Icon, badge }) {
  return (
    <Card className={styles.metricCard}>
      <div className={styles.metricTop}>
        <span className={styles.metricLabel}>{label}</span>
        {Icon && <Icon size={16} color={color} opacity={0.8} />}
      </div>
      <div className={styles.metricValue} style={{ color }}>{value}</div>
      {sub && <div className={styles.metricSub}>{sub}</div>}
      {badge && <span className={styles.metricBadge} style={{ background: `${color}22`, color }}>{badge}</span>}
    </Card>
  )
}

export function EmptyState({ icon, title, sub }) {
  return (
    <div className={styles.emptyState}>
      <div className={styles.emptyIcon}>{icon}</div>
      <div className={styles.emptyTitle}>{title}</div>
      <div className={styles.emptySub}>{sub}</div>
    </div>
  )
}

export function Alert({ type = 'error', message }) {
  const colors = { error: '#ef4444', warning: '#f59e0b', success: '#22c55e', info: 'var(--accent)' }
  return (
    <div className={styles.alert} style={{ borderColor: colors[type], background: `${colors[type]}11` }}>
      <span style={{ color: colors[type], fontSize: 13, fontWeight: 600 }}>{message}</span>
    </div>
  )
}
