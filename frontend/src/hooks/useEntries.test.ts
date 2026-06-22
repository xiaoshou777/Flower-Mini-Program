import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useEntries } from './useEntries'
import * as api from '../api/client'

vi.mock('../api/client')

const mockEntry = (id: number) => ({
  id,
  date: '2026-06-07',
  did_today: `did ${id}`,
  diary: `diary ${id}`,
  plan: `plan ${id}`,
  created_at: '',
  updated_at: '',
})

describe('useEntries', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetchLatest populates latest state', async () => {
    const entries = Array.from({ length: 100 }, (_, i) => mockEntry(i + 1))
    vi.mocked(api.getLatestEntries).mockResolvedValue(entries)

    const { result } = renderHook(() => useEntries())
    await act(async () => {
      await result.current.fetchLatest()
    })

    expect(result.current.latest.length).toBe(100)
  })

  it('create updates today and refreshes latest', async () => {
    const newEntry = mockEntry(1)
    vi.mocked(api.createEntry).mockResolvedValue(newEntry)
    vi.mocked(api.getLatestEntries).mockResolvedValue([newEntry])
    vi.mocked(api.getTodayEntry).mockResolvedValue(null)

    const { result } = renderHook(() => useEntries())
    await act(async () => {
      await result.current.create({ did_today: 'A', diary: 'B', plan: 'C' })
    })

    expect(result.current.today).not.toBeNull()
    expect(result.current.today!.id).toBe(1)
  })
})
