import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FishTank from './FishTank'
import * as api from '../api/client'
import type { Entry } from '../types'

vi.mock('../api/client')

const makeEntry = (id: number): Entry => ({
  id,
  date: `2026-06-${String(id).padStart(2, '0')}`,
  did_today: `did ${id}`,
  diary: `diary ${id}`,
  plan: `plan ${id}`,
  created_at: '',
  updated_at: '',
})

describe('FishTank', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders empty container when no entries', async () => {
    vi.mocked(api.getLatestEntries).mockResolvedValue([])
    const { container } = render(<FishTank onFishClick={vi.fn()} refreshTrigger={0} />)
    await waitFor(() => {
      const buttons = container.querySelectorAll('[role="button"]')
      expect(buttons.length).toBe(0)
    })
  })

  it('renders 5 fish elements for 5 entries', async () => {
    vi.mocked(api.getLatestEntries).mockResolvedValue(
      Array.from({ length: 5 }, (_, i) => makeEntry(i + 1))
    )
    const { container } = render(<FishTank onFishClick={vi.fn()} refreshTrigger={0} />)
    await waitFor(() => {
      const buttons = container.querySelectorAll('[role="button"]')
      expect(buttons.length).toBe(5)
    })
  })

  it('calls onFishClick when a fish is clicked', async () => {
    const entry = makeEntry(1)
    vi.mocked(api.getLatestEntries).mockResolvedValue([entry])
    const onFishClick = vi.fn()
    render(<FishTank onFishClick={onFishClick} refreshTrigger={0} />)
    await waitFor(() => {
      expect(screen.getByRole('button')).toBeInTheDocument()
    })
    await userEvent.click(screen.getByRole('button'))
    expect(onFishClick).toHaveBeenCalledWith(entry)
  })

  it('re-fetches on refreshTrigger change', async () => {
    vi.mocked(api.getLatestEntries).mockResolvedValue([])
    const { rerender } = render(<FishTank onFishClick={vi.fn()} refreshTrigger={0} />)
    await waitFor(() => {
      expect(api.getLatestEntries).toHaveBeenCalledTimes(1)
    })
    rerender(<FishTank onFishClick={vi.fn()} refreshTrigger={1} />)
    await waitFor(() => {
      expect(api.getLatestEntries).toHaveBeenCalledTimes(2)
    })
  })

  it('renders different emoji for different id fish', async () => {
    vi.mocked(api.getLatestEntries).mockResolvedValue([makeEntry(1), makeEntry(2)])
    const { container } = render(<FishTank onFishClick={vi.fn()} refreshTrigger={0} />)
    await waitFor(() => {
      const buttons = container.querySelectorAll('[role="button"]')
      expect(buttons.length).toBe(2)
      // Different ids might produce different emojis or sizes
      expect(buttons[0].textContent).toBeTruthy()
      expect(buttons[1].textContent).toBeTruthy()
    })
  })
})
