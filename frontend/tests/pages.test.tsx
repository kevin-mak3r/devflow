// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react'
import App from '../src/App'
import { api } from '../src/services/api'

const user = { id: 'u1', fullName: 'QA Local', email: 'qa@example.invalid', jobTitle: 'QA' }
const project = { id: 'p1', key: 'DEV', name: 'Proyecto QA', status: 'Active', tasksCount: 1 }
const task = { id: 't1', taskNumber: 'DEV-1', title: 'Tarea de revisión', priority: 2, assignees: [], labels: [] }
const responses = {
  '/organizations': [{ id: 'o1', name: 'Empresa QA', role: 'Owner' }],
  '/organizations/o1/dashboard': { totalTasks: 4, completedTasks: 3, recentProjects: [], recentActivities: [] },
  '/organizations/o1/members': [{ ...user, fullName: 'Persona invitada', role: 4 }],
  '/projects/by-org/o1': { items: [project], totalCount: 1, pageNumber: 1, pageSize: 10 },
  '/projects/p1/board': { id: 'b1', name: 'Kanban', columns: [{ id: 'c1', name: 'Revisión', tasks: [task] }, { id: 'c2', name: 'Terminadas', tasks: [] }] },
  '/tasks/t1': { ...task, description: 'Detalle de prueba', createdBy: user, subtasks: [], comments: [] }
}
function open(path: string) {
  window.history.replaceState({}, '', path)
  return render(<App />)
}
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
  localStorage.setItem('devflow_user', JSON.stringify(user))
  localStorage.setItem('devflow_token', 'fake')
  vi.spyOn(api, 'get').mockImplementation(async path => ({ data: responses[path] }) as any)
})
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks() })

it('renders dashboard progress', async () => {
  open('/')
  expect(await screen.findByText(/75%/)).toBeTruthy()
})
it('lists organization members', async () => {
  open('/team')
  expect(await screen.findByText('Persona invitada')).toBeTruthy()
})
it('opens the project creation form', async () => {
  open('/projects')
  expect(await screen.findByText(project.name)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /nuevo proyecto/i }))
  expect(screen.getByPlaceholderText(/Core API/)).toBeTruthy()
})
it('opens Kanban task details', async () => {
  open('/projects/p1/board')
  fireEvent.click(await screen.findByText(task.title))
  expect(await screen.findByText('Detalle de prueba')).toBeTruthy()
})
it.each([false,true])('authenticates through the form, register=%s', async register => {
  localStorage.clear()
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { user, token: 'session' } })
  const { container } = open('/projects')
  await screen.findByPlaceholderText('usuario@empresa.com')
  if (register) {
    fireEvent.click(screen.getByText(/Regístrate aquí/))
    fireEvent.change(screen.getByPlaceholderText(/Sofia/), { target: { value: user.fullName } })
  }
  fireEvent.change(container.querySelector('input[type=email]')!, { target: { value: user.email } })
  fireEvent.change(container.querySelector('input[type=password]')!, { target: { value: 'FixtureQA!123' } })
  fireEvent.submit(container.querySelector('form')!)
  await waitFor(() => expect(post.mock.calls[0]?.[0]).toBe(register ? '/auth/register' : '/auth/login'))
  expect(await screen.findByText(/75%/)).toBeTruthy()
})
function submit(input: HTMLElement, value: string) {
  fireEvent.change(input, { target: { value } })
  fireEvent.submit(input.closest('form')!)
}

it('invites a guest with the selected role', async () => {
  vi.spyOn(window, 'alert').mockImplementation(() => {})
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} })
  open('/team')
  await screen.findByText('Persona invitada')
  fireEvent.change(screen.getByLabelText('Rol del nuevo integrante'), { target: { value: '4' } })
  const email = screen.getByPlaceholderText('colaborador@empresa.com')
  submit(email, 'new@example.invalid')
  await waitFor(() => expect(post).toHaveBeenCalledWith('/organizations/o1/members', { email: 'new@example.invalid', role: 4 }))
  await waitFor(() => expect((email as HTMLInputElement).value).toBe(''))
})

it('normalizes a project key before saving', async () => {
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} })
  open('/projects')
  await screen.findByText(project.name)
  fireEvent.click(screen.getByRole('button', { name: /nuevo proyecto/i }))
  fireEvent.change(screen.getByPlaceholderText(/Core API/), { target: { value: 'API' } })
  submit(screen.getByPlaceholderText(/CORE, DEV/), 'dev')
  await waitFor(() => expect(post).toHaveBeenCalledWith('/projects/by-org/o1', expect.objectContaining({ key: 'DEV' })))
  await waitFor(() => expect(screen.queryByPlaceholderText(/Core API/)).toBeNull())
})

it('creates a task with the selected priority', async () => {
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} })
  open('/projects/p1/board')
  await screen.findByText(task.title)
  fireEvent.click(screen.getByText('Nueva Tarea'))
  fireEvent.change(screen.getByLabelText('Prioridad de la tarea'), { target: { value: '3' } })
  submit(screen.getByPlaceholderText(/Implementar/), 'Entrega')
  await waitFor(() => expect(post).toHaveBeenCalledWith('/projects/p1/tasks', expect.objectContaining({ columnId: 'c1', priority: 3, title: 'Entrega' })))
  await waitFor(() => expect(screen.queryByText('Nueva Tarea Kanban')).toBeNull())
})

it('adds a subtask and comment from the detail panel', async () => {
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: {} })
  open('/projects/p1/board')
  fireEvent.click(await screen.findByText(task.title))
  submit(await screen.findByPlaceholderText(/nueva subtarea/i), ' Revisión ')
  await waitFor(() => expect(post).toHaveBeenCalledWith('/tasks/t1/subtasks', { title: 'Revisión' }))
  submit(await screen.findByPlaceholderText(/comentario técnico/), ' Listo ')
  await waitFor(() => expect(post).toHaveBeenCalledWith('/tasks/t1/comments', { content: 'Listo' }))
})

it('requires confirmation before deleting a task', async () => {
  const remove = vi.spyOn(api, 'delete').mockResolvedValue({ data: null })
  vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
  open('/projects/p1/board')
  fireEvent.click(await screen.findByText(task.title))
  const button = await screen.findByTitle('Eliminar tarea')
  fireEvent.click(button)
  expect(remove).not.toHaveBeenCalled()
  fireEvent.click(button)
  await waitFor(() => expect(screen.queryByText('Detalle de prueba')).toBeNull())
  expect(remove).toHaveBeenCalledWith('/tasks/t1')
})

it('moves a task by drag and drop', async () => {
  const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} })
  open('/projects/p1/board')
  const card = (await screen.findByText(task.title)).closest('[draggable]')!
  const dataTransfer = { setData: vi.fn(), getData: () => task.id }
  fireEvent.dragStart(card, { dataTransfer })
  expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', task.id)
  const target = screen.getByText('Terminadas')
  fireEvent.dragOver(target, { dataTransfer })
  fireEvent.drop(target, { dataTransfer })
  await waitFor(() => expect(patch).toHaveBeenCalledWith('/tasks/t1', { columnId: 'c2' }))
})

it('opens a card with Enter and changes the column without dragging', async () => {
  const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: {} })
  open('/projects/p1/board')
  const card = await screen.findByRole('button', { name: /Tarea de revisión/ })
  fireEvent.keyDown(card, { key: 'Enter' })
  const select = await screen.findByLabelText(/Mover a columna/)
  fireEvent.change(select, { target: { value: 'c2' } })
  await waitFor(() => expect(patch).toHaveBeenCalledWith('/tasks/t1', { columnId: 'c2' }))
  fireEvent.click(screen.getByLabelText('Cerrar detalles'))
  expect(screen.queryByText('Detalle de prueba')).toBeNull()
})

it('opens the organization selector and dismisses it with Escape', async () => {
  open('/')
  await screen.findByText(/75%/)
  const switcher = screen.getByRole('button', { name: /Empresa QA/ })
  fireEvent.click(switcher)
  expect(switcher.getAttribute('aria-expanded')).toBe('true')
  expect(screen.getByRole('button', { name: /Nueva Organización/ })).toBeTruthy()
  fireEvent.keyDown(switcher, { key: 'Escape' })
  expect(switcher.getAttribute('aria-expanded')).toBe('false')
})
