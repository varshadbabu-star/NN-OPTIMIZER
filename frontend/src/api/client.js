import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({ baseURL: BASE, timeout: 120_000 })

export const uploadModel = (file, onProgress) => {
  const form = new FormData()
  form.append('file', file)
  return api.post('/upload-model', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: e => onProgress?.(Math.round((e.loaded * 100) / e.total)),
  })
}

export const analyzeModel = (jobId) =>
  api.post('/analyze', { job_id: jobId })

export const optimizeModel = (jobId, overrides = []) =>
  api.post('/optimize', { job_id: jobId, overrides })

export const getResults = (jobId) =>
  api.get(`/results/${jobId}`)

export const listJobs = () =>
  api.get('/jobs')

export default api
