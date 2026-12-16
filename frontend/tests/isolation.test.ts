// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'

it('keeps the demo isolated from an existing session and any HTTP adapter', async () => {
  window.history.replaceState({}, '', '/demo')
  localStorage.setItem('devflow_token', 'session-sentinel')
  const read = vi.spyOn(Storage.prototype, 'getItem')
  const network = vi.fn().mockRejectedValue(new Error('Network requests disabled'))
  try {
    const { api } = await import('../src/services/api')
    const { data } = await api.get('/organizations/studio/dashboard', { adapter: network })
    expect(data.totalTasks).toBe(20)
    await expect(api.post('/auth/login', {}, { adapter: network })).rejects.toThrow('Operación no disponible')
    expect(network).not.toHaveBeenCalled()
    expect(read).not.toHaveBeenCalledWith('devflow_token')
    expect(localStorage.getItem('devflow_token')).toBe('session-sentinel')
  } finally {
    read.mockRestore()
    localStorage.clear()
    window.history.replaceState({}, '', '/')
  }
})
