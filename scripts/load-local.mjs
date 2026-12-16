// Solo para la instancia de pruebas local. Crea una cuenta por usuario virtual.
const base = 'http://127.0.0.1:15175/api'
const users = 5
const seconds = 180
const samples = []
let errors = 0

async function request(path, options = {}) {
  const response = await fetch(base + path, { ...options, redirect: 'error', signal: AbortSignal.timeout(5000) })
  if (!response.ok) throw new Error('HTTP ' + response.status)
  return response.json()
}

async function session() {
  const account = await request('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: crypto.randomUUID() + '@example.invalid', password: 'Qa!3' + crypto.randomUUID(), fullName: 'Local QA' })
  })
  const headers = { Authorization: 'Bearer ' + account.token }
  const [org] = await request('/organizations', { headers })
  const projects = await request('/projects/by-org/' + org.id, { headers })
  return { headers, paths: [
    '/organizations/' + org.id + '/dashboard', '/organizations/' + org.id + '/members',
    '/projects/by-org/' + org.id, '/projects/' + projects.items[0].id + '/board'
  ] }
}

const clients = await Promise.all(Array.from({ length: users }, session))
const start = performance.now()
await Promise.all(clients.map(async ({ headers, paths }, i) => {
  while (performance.now() - start < seconds * 1000) {
    const before = performance.now()
    try { await request(paths[i++ % paths.length], { headers }) } catch { errors++ }
    samples.push(performance.now() - before)
    await new Promise(resolve => setTimeout(resolve, 200))
  }
}))
const elapsed = (performance.now() - start) / 1000
samples.sort((a, b) => a - b)
const percentile = n => Math.round(samples[Math.ceil(samples.length * n / 100) - 1])
console.log({ users, elapsed, requests: samples.length, errors, rps: samples.length / elapsed,
  p50ms: percentile(50), p95ms: percentile(95), p99ms: percentile(99) })
if (errors) process.exitCode = 1
