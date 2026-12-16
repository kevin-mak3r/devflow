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
  '/projects/p1/board': { id: 'b1', name: 'Kanban', columns: [{ id: 'c1', name: 'Revisión', tasks: [task] }] },
  '/tasks/t1': { ...task, description: 'Detalle de prueba', createdBy: user, subtasks: [], comments: [] }
}
function open(path: string) {
  window.history.replaceState({}, '', path)
  return render(<App />)
}
beforeEach(() => {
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