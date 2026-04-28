import React, { useState } from 'react'
import Sidebar from './components/Sidebar.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ModelUpload from './pages/ModelUpload.jsx'
import Analysis from './pages/Analysis.jsx'
import Results from './pages/Results.jsx'
import styles from './App.module.css'

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [job, setJob] = useState(null)        // { job_id, filename, size_mb }
  const [analysis, setAnalysis] = useState(null)
  const [results, setResults] = useState(null)

  const ctx = { job, setJob, analysis, setAnalysis, results, setResults, setPage }

  return (
    <div className={styles.layout}>
      <Sidebar page={page} setPage={setPage} job={job} />
      <main className={styles.main}>
        {page === 'dashboard' && <Dashboard ctx={ctx} />}
        {page === 'upload'    && <ModelUpload ctx={ctx} />}
        {page === 'analysis'  && <Analysis ctx={ctx} />}
        {page === 'results'   && <Results ctx={ctx} />}
      </main>
    </div>
  )
}
