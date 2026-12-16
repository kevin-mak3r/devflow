// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, renderHook, act, waitFor } from '@testing-library/react'
import { AuthProvider, useAuth } from '../src/context/AuthContext'
import { api } from '../src/services/api'

const user = { id: 'u1', fullName: 'QA', email: 'qa@example.invalid', createdAtUtc: '' }
const open = () => renderHook(useAuth, { wrapper: AuthProvider })
beforeEach(() => {
  localStorage.clear()
  vi.spyOn(api, 'get').mockResolvedValue({ data: [{ id: 'a' }, { id: 'b' }] })
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('starts signed out', () => {
  const { result } = open()
  expect(result.current.isLoading).toBe(false)
  expect(result.current.user).toBeNull()
  expect(api.get).not.toHaveBeenCalled()
})

it.each(['{', 'null', '{}', ''])('clears invalid session %s', value => {
  localStorage.setItem('devflow_token', 'fake')
  localStorage.setItem('devflow_user', value)
  expect(open().result.current.token).toBeNull()
  expect(localStorage.length).toBe(0)
})

it.each([['b','b'],['missing','a']])('restores organization %s', async (saved, expected) => {
  localStorage.setItem('devflow_token', 'fake')
  localStorage.setItem('devflow_user', JSON.stringify(user))
  localStorage.setItem('devflow_current_org_id', saved)
  const { result } = open()
  await waitFor(() => expect(result.current.currentOrg?.id).toBe(expected))
  expect(result.current.user).toEqual(user)
})

it('logs in, switches organization, refreshes and logs out', async () => {
  const { result } = open()
  act(() => result.current.login('fake', user))
  await waitFor(() => expect(result.current.organizations).toHaveLength(2))
  act(() => result.current.selectOrganization(result.current.organizations[1]))
  expect(localStorage.getItem('devflow_current_org_id')).toBe('b')
  await act(() => result.current.refreshOrganizations())
  expect(result.current.currentOrg?.id).toBe('b')
  act(() => result.current.logout())
  expect(result.current.organizations).toEqual([])
  expect(localStorage.length).toBe(0)
})