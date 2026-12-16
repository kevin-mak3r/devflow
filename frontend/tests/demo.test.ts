// @vitest-environment jsdom
import axios from 'axios'
import { beforeEach, it, expect } from 'vitest'
import { createDemo } from '../src/services/demo'

const api = axios.create()
const dashboard = '/organizations/studio/dashboard'
const listing = '/projects/by-org/studio'
beforeEach(() => { api.defaults.adapter = createDemo() })

it('keeps demo writes isolated and resets them on a new visit', async () => {
  const initial = (await api.get(dashboard)).data
  expect(initial.totalTasks).toBe(20)
  expect(initial.completedTasks).toBe(10)
  const path = '/projects/' + initial.recentProjects[0].id
  const { columns } = (await api.get(path + '/board')).data
  const task = columns[0].tasks[0]
  const item = '/tasks/' + task.id
  await api.patch(item, { columnId: columns[3].id })
  expect((await api.get(dashboard)).data.completedTasks).toBe(11)
  expect((await api.get(item)).data.columnId).toBe(columns[3].id)
  await expect(api.patch(item, { columnId: 'unknown' })).rejects.toThrow()
  api.defaults.adapter = createDemo()
  expect((await api.get(dashboard)).data.completedTasks).toBe(10)
})

it('creates, filters and paginates projects', async () => {
  const draft = { name: 'Audio', key: 'AUD', description: 'Prueba de sonido' }
  await api.post(listing, draft)
  await expect(api.post(listing, draft)).rejects.toThrow()
  const found = (await api.get(listing, { params: { search: 'audio', status: 'Active' } })).data
  expect(found.items).toHaveLength(1)
  expect(found.items[0].name).toBe('Audio')
  expect((await api.get(listing, { params: { page: 2, pageSize: 3 } })).data.items).toHaveLength(1)
  expect((await api.get(listing, { params: { status: 'Archived' } })).data.items).toHaveLength(0)
})

it('updates counts after adding subtasks, comments and deleting tasks', async () => {
  const project = (await api.get(listing)).data.items[0]
  const path = '/projects/' + project.id
  const columnId = (await api.get(path + '/board')).data.columns[0].id
  const created = await api.post(path + '/tasks', { title: 'QA', priority: 3, columnId })
  const item = '/tasks/' + created.data.id
  const sub = await api.post(item + '/subtasks', { title: 'Revisar' })
  await api.patch('/tasks/subtasks/' + sub.data.subtasks[0].id + '/toggle')
  await api.post(item + '/comments', { content: 'Correcto' })
  const detail = (await api.get(item)).data
  expect(detail.comments[0].content).toBe('Correcto')
  expect(detail.subtasks[0].isCompleted).toBe(true)
  expect((await api.get(dashboard)).data.totalTasks).toBe(21)
  await api.delete(item)
  await expect(api.get(item)).rejects.toThrow()
  expect((await api.get(dashboard)).data.totalTasks).toBe(20)
})

it('rejects invitations and unknown routes locally', async () => {
  const members = '/organizations/studio/members'
  expect((await api.get(members)).data).toHaveLength(4)
  await expect(api.post(members, {})).rejects.toThrow()
  await expect(api.get('/auth/me')).rejects.toThrow()
})
