import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useDraft } from './useDraft'
import * as api from '../api/client'

vi.mock('../api/client')

describe('useDraft', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loadDraft populates state on mount', async () => {
    vi.mocked(api.getDraft).mockResolvedValue({
      did_today: 'coding',
      diary: 'good day',
      plan: 'exercise',
    })

    const { result } = renderHook(() => useDraft())
    await waitFor(() => {
      expect(result.current.draft.did_today).toBe('coding')
    })
    expect(result.current.draft.diary).toBe('good day')
    expect(result.current.draft.plan).toBe('exercise')
  })

  it('saveDraft calls API and shows saved', async () => {
    const data = { did_today: 'read', diary: 'ok', plan: 'run' }
    vi.mocked(api.getDraft).mockResolvedValue({ did_today: '', diary: '', plan: '' })
    vi.mocked(api.saveDraft).mockResolvedValue(data)

    const { result } = renderHook(() => useDraft())
    await act(async () => {
      await result.current.saveDraft(data)
    })

    expect(api.saveDraft).toHaveBeenCalledWith(data)
    expect(result.current.saved).toBe(true)
  })
})
