import React from 'react'
import { LayoutDashboard, Upload, FlaskConical, BarChart3, Cpu, Circle } from 'lucide-react'
import s from './Sidebar.module.css'

const NAV = [
  { id: 'dashboard', label: 'Dashboard',    Icon: LayoutDashboard },
  { id: 'upload',    label: 'Model Upload', Icon: Upload },
  { id: 'analysis',  label: 'Analysis',     Icon: FlaskConical },
  { id: 'results',   label: 'Results',      Icon: BarChart3 },
]

export default function Sidebar({ page, setPage, job }) {
  return (
    <nav className={s.sidebar}>
      <div className={s.logo}>
        <div className={s.logoIcon}><Cpu size={18} /></div>
        <div>
          <div className={s.logoTitle}>NN Optimizer</div>
          <div className={s.logoSub}>precision-ai · v1.0</div>
        </div>
      </div>

      <div className={s.navSection}>
        <div className={s.navLabel}>Navigation</div>
        {NAV.map(({ id, label, Icon }) => (
          <button
            key={id}
            className={`${s.navItem} ${page === id ? s.active : ''}`}
            onClick={() => setPage(id)}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      <div className={s.footer}>
        <div className={s.statusRow}>
          <Circle size={7} fill="#22c55e" color="#22c55e" className={s.dot} />
          <span>System Online</span>
        </div>
        {job && (
          <div className={s.jobInfo}>
            <div className={s.jobFile}>{job.filename}</div>
            <div className={s.jobMeta}>{job.size_mb} MB · ready</div>
          </div>
        )}
      </div>
    </nav>
  )
}
