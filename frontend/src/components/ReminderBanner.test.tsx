import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ReminderBanner from './ReminderBanner'
import * as api from '../api/client'

vi.mock('../api/client')

describe('ReminderBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders nothing when has_reminder is false', async () => {
    vi.mocked(api.getReminder).mockResolvedValue({
      date: '2026-06-06', plan: '', has_reminder: false,
    })
    const { container } = render(<ReminderBanner />)
    await waitFor(() => {
      expect(container.innerHTML).toBe('')
    })
  })

  it('renders plan text when has_reminder is true', async () => {
    vi.mocked(api.getReminder).mockResolvedValue({
      date: '2026-06-06', plan: '跑步', has_reminder: true,
    })
    render(<ReminderBanner />)
    await waitFor(() => {
      expect(screen.getByText(/跑步/)).toBeInTheDocument()
    })
  })

  it('hides after clicking close button', async () => {
    vi.mocked(api.getReminder).mockResolvedValue({
      date: '2026-06-06', plan: '跑步', has_reminder: true,
    })
    const { container } = render(<ReminderBanner />)
    await waitFor(() => {
      expect(screen.getByText(/跑步/)).toBeInTheDocument()
    })
    await userEvent.click(screen.getByLabelText('关闭提醒'))
    expect(container.innerHTML).toBe('')
  })
})
