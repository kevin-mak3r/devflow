import type { AxiosAdapter } from 'axios'
import type { Project, TaskDetail, ActivityLog } from '../types'

export const demoOnly = import.meta.env.MODE === "recruiter"
export const isDemo = demoOnly || /^\/demo(?:\/|$)/.test(window.location.pathname)
const date = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString()
export const demoUser = { id: 'ana', fullName: 'Ana Rivera', email: 'ana@example.invalid', jobTitle: 'Product Lead', createdAtUtc: date(-90) }
export const demoOrg = { id: 'studio', name: 'Estudio Norte', slug: 'norte', role: 'Owner', membersCount: 4, projectsCount: 3 }

export function createDemo(): AxiosAdapter {
  const people = [demoUser, ...['Mateo Silva', 'Lucía Castro', 'Leo Mora'].map((fullName, i) =>
    ({ id: 'p' + i, fullName, email: 'equipo' + i + '@example.invalid' }))]
  const columns = ['Pendientes', 'En curso', 'Revisión', 'Hecho'].map((name, i) => ({
    id: 'col' + i, name, position: i, colorHex: ['#94a3b8','#7c9cff','#ffbb55','#34d399'][i], isDoneColumn: i === 3
  }))
  const projects: Project[] = []
  const tasks: TaskDetail[] = []
  const log: ActivityLog[] = []
  let seq = 0
  function activity(action: string, details: string, who = people[0], days = 0) {
    log.unshift({ id: String(++seq), userName: who.fullName, action, details, createdAtUtc: date(days) })
  }
  function project(name: string, key: string, description: string) {
    const p = { id: 'project-' + ++seq, organizationId: demoOrg.id, name, key, description,
      status: 'Active', tasksCount: 0, createdAtUtc: date() }
    projects.unshift(p)
    return p
  }
  function add(p: Project, title: string, columnId: string, priority: number, description: string) {
    const t: TaskDetail = { id: 'task-' + ++seq, projectId: p.id, taskNumber: p.key + '-' + seq,
      columnId, title, description, priority, createdBy: demoUser, createdAtUtc: date(-3),
      position: seq, subtasks: [], comments: [], labels: [], assignees: [] }
    tasks.push(t)
    return t
  }
  const seeds: [string,string,string,string[]][] = [
    ['Analítica de producto','DAT','Métricas de activación y retención',['Definir cohortes','Medir conversión','Validar eventos','Publicar informe']],
    ['Sistema de diseño','UI','Componentes compartidos y accesibilidad',['Documentar botones','Validar contraste','Probar navegación con teclado','Crear iconos','Ajustar espaciado','Unificar tipografía']],
    ['Aplicación móvil','APP','Lanzamiento de la nueva experiencia de compra',['Diseñar la pantalla de pedidos','Preparar pruebas de pago','Integrar el mapa de entregas','Medir el tiempo de carga','Revisar el flujo de compra','Validar el inicio de sesión','Optimizar las imágenes','Configurar el catálogo','Definir los criterios de entrega','Probar el carrito']]
  ]
  for (const [name,key,desc,titles] of seeds) {
    const p = project(name,key,desc)
    titles.forEach((title,i) => {
      const stage = i < titles.length / 2 ? Math.min(2, Math.floor(i * 3 / (titles.length / 2))) : 3
      const t = add(p,title,columns[stage].id,[3,2,4,1][i%4],desc + '. Verifica el resultado en escritorio y móvil.')
      t.assignees = [people[i%4]]
      t.dueDate = date(i + 1)
      t.subtasks = ['Validar requisitos','Compartir resultado'].map((label,j) =>
        ({ id: 'sub' + ++seq, title: label, isCompleted: stage === 3 || (stage > 0 && j === 0), position: j }))
    })
  }
  activity('completó una tarea','Probar el carrito',people[1],-1)
  activity('inició una tarea','Integrar el mapa de entregas',people[2],-0.25)
  activity('solicitó revisión','Revisar el flujo de compra',people[3],-0.04)

  return async config => {
    const [, resource, id, op, sub] = (config.url || '').split('/')
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data ?? {}
    const params = config.params ?? {}
    const method = config.method
    const list = projects.map(p => ({ ...p, tasksCount: tasks.filter(t => t.projectId === p.id).length }))
    const done = tasks.filter(t => t.columnId === 'col3').length
    function result(data: unknown) {
      return { data: structuredClone(data), status: 200, statusText: 'OK', headers: {}, config }
    }
    if (resource === 'organizations' && id === demoOrg.id && method === 'get') {
      if (op === 'members') return result(people.map((p,i) => ({ ...p, userId: p.id, role: Math.min(3,i+1) })))
      if (op === 'dashboard') return result({ totalProjects: list.length, totalTasks: tasks.length,
        completedTasks: done, pendingTasks: tasks.length - done,
        highPriorityTasks: tasks.filter(t => t.priority >= 3).length,
        recentProjects: list.slice(0,5), recentActivities: log.slice(0,6) })
    }
    if (resource === 'projects' && id === 'by-org' && op === demoOrg.id) {
      if (method === 'post') {
        if (projects.some(p => p.key === body.key)) throw new Error('Clave repetida')
        activity('creó un proyecto',body.name)
        return result(project(body.name,body.key,body.description))
      }
      const items = list.filter(p => (params.status === 'All' || !params.status || p.status === params.status) &&
        (p.name+' '+p.key).toLowerCase().includes((params.search || '').toLowerCase()))
      const start = ((params.page ?? 1)-1)*(params.pageSize ?? 9)
      return result({ items: items.slice(start,start+(params.pageSize ?? 9)), totalCount: items.length })
    }
    const p = projects.find(x => x.id === id)
    if (resource === 'projects' && p) {
      if (op === 'board') return result({ id, projectId: id, name: p.name, columns: columns.map(c => ({
        ...c, tasks: tasks.filter(t => t.projectId === id && t.columnId === c.id).map(t => ({
          ...t, subtasksCount: t.subtasks.length, completedSubtasksCount: t.subtasks.filter(s => s.isCompleted).length, commentsCount: t.comments.length
        })) })) })
      if (op === 'tasks' && method === 'post') {
        activity('creó una tarea',body.title)
        return result(add(p,body.title,body.columnId,body.priority,body.description))
      }
    }
    if (resource === 'tasks') {
      if (id === 'subtasks' && sub === 'toggle') {
        const item = tasks.flatMap(t => t.subtasks).find(s => s.id === op)
        if (item) { item.isCompleted = !item.isCompleted; return result(item) }
      }
      const t = tasks.find(x => x.id === id)
      if (t) {
        if (method === 'delete') { tasks.splice(tasks.indexOf(t),1); activity('eliminó una tarea',t.title) }
        if (method === 'patch') {
          const dest = columns.find(c => c.id === body.columnId)
          if (!dest) throw new Error('Columna desconocida')
          t.columnId = dest.id
          activity('movió una tarea a '+dest.name,t.title)
        }
        if (op === 'subtasks') t.subtasks.push({ id: 'sub'+ ++seq, title: body.title, isCompleted: false, position: t.subtasks.length })
        if (op === 'comments') {
          t.comments.push({ id: 'msg'+ ++seq, userId: demoUser.id, userName: demoUser.fullName, content: body.content, createdAtUtc: date() })
          activity('comentó una tarea',t.title)
        }
        return result(t)
      }
    }
    throw new Error('Operación no disponible en la demostración')
  }
}
