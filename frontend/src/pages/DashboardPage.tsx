import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ArrowRight, Layers, Flag, ListChecks } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import { isDemo } from '../services/demo'
import type { DashboardMetrics } from '../types'

export function DashboardPage() {
  const { currentOrg } = useAuth()
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!currentOrg) return
    const controller = new AbortController()
    setMetrics(null)
    setError(false)
    api.get<DashboardMetrics>(`/organizations/${currentOrg.id}/dashboard`, { signal: controller.signal })
      .then(res => { if (!controller.signal.aborted) setMetrics(res.data) })
      .catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [currentOrg, retry])

  if (!currentOrg) return <p role="status">Selecciona una organización para ver su actividad.</p>
  if (error) return <div role="alert">No se pudo cargar el resumen. <button onClick={() => setRetry(n => n+1)}>Reintentar</button></div>
  if (!metrics) return <p role="status">Cargando resumen…</p>

  const { recentProjects: projects, recentActivities: events, completedTasks, totalTasks } = metrics
  const progress = totalTasks ? Math.round(completedTasks / totalTasks * 100) : 0
  const max = Math.max(1, ...projects.map(p => p.tasksCount))
  const first = projects[0]
  const stats = [
    { title: 'Proyectos', value: metrics.totalProjects, icon: Layers, color: '#b9adff' },
    { title: 'Por terminar', value: metrics.pendingTasks, icon: ListChecks, color: '#67d5ff' },
    { title: 'Prioridad alta o urgente', value: metrics.highPriorityTasks, icon: Flag, color: '#ffbf80' }
  ]
  return <div className="overview">
    <div className="overview-heading">
      <div><p className="eyebrow">{currentOrg.name}</p><h1>Resumen del equipo</h1></div>
      {first && <Link className="board-link" to={`/projects/${first.id}/board`}>Abrir tablero <ArrowRight size={17}/></Link>}
    </div>
    {isDemo && <p className="demo-note">Prueba el flujo con una tarea de <strong>{first?.name}</strong>. Cambia su columna y vuelve aquí para ver el avance. Los cambios se borran al recargar.</p>}
    <section aria-label="Indicadores" className="summary-grid">
      <div className="progress-card">
        <div className="ring" style={{background: `conic-gradient(#58e4be ${progress}%,#343b5c 0)`}}><b>{progress}%</b></div>
        <div><h2>Avance global</h2><p>{completedTasks} de {totalTasks} tareas finalizadas</p></div>
      </div>
      {stats.map(({title,value,icon:Icon,color}) => <div className="metric" key={title}>
        <Icon size={19} style={{color}}/><strong>{value ?? 0}</strong><span>{title}</span>
      </div>)}
    </section>
    <div className="overview-body">
      <section className="panel">
        <div className="panel-title"><h2>Proyectos recientes</h2><Link to="/projects">Ver todos</Link></div>
        <p className="hint">Tareas por proyecto</p>
        {projects.map((p,i) => <Link key={p.id} className="project-row" to={`/projects/${p.id}/board`}>
          <span className="project-key">{p.key}</span>
          <div><strong>{p.name}</strong><div className="bar"><div style={{width: (100*p.tasksCount/max)+'%',background:['#a295ff','#5cdac1','#6acbff','#ffbc7d','#ee9dcd'][i%5]}}/></div></div>
          <span>{p.tasksCount} <span className="sr-only">tareas</span></span><ArrowUpRight size={17}/>
        </Link>)}
        {!first && <Link to="/projects">Crea tu primer proyecto →</Link>}
      </section>
      <section className="panel"><h2>Actividad reciente</h2>
        {!events.length && <p className="hint">Aquí aparecerán los cambios del equipo.</p>}
        <ol>{events.slice(0,5).map(e => <li key={e.id}>
          <span className="initial" aria-hidden="true">{e.userName.slice(0,1)}</span>
          <div><strong>{e.userName}</strong> {e.action}<p>{e.details}</p>
          <time dateTime={e.createdAtUtc}>{new Date(e.createdAtUtc).toLocaleString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time></div>
        </li>)}</ol>
      </section>
    </div>
  </div>
}
