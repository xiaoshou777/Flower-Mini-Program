import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import EntryModal from './EntryModal'
import type { Entry } from '../types'

const entry: Entry = {
  id: 1,
  date: '2026-06-01',
  did_today: '写了代码',
  diary: '充实的一天',
  plan: '跑步',
  created_at: '',
  updated_at: '',
}

describe('EntryModal', () => {
  it('renders nothing when isOpen is false', () => {
    const { container } = render(<EntryModal entry={entry} isOpen={false} onClose={vi.fn()} />)
    expect(container.innerHTML).toBe('')
  })

  it('shows date and diary initially, hides plan and did_today', () => {
    render(<EntryModal entry={entry} isOpen={true} onClose={vi.fn()} />)
    expect(screen.getByText('2026-06-01')).toBeInTheDocument()
    expect(screen.getByText('充实的一天')).toBeInTheDocument()
    // Plan is never shown
    expect(screen.queryByText('跑步')).not.toBeInTheDocument()
    // did_today is hidden until reveal
    expect(screen.queryByText('写了代码')).not.toBeInTheDocument()
    // Reveal button is visible
    expect(screen.getByText('🔍 查看详情')).toBeInTheDocument()
  })

  it('reveals did_today after clicking 查看详情', async () => {
    render(<EntryModal entry={entry} isOpen={true} onClose={vi.fn()} />)
    expect(screen.queryByText('写了代码')).not.toBeInTheDocument()
    await userEvent.click(screen.getByText('🔍 查看详情'))
    expect(screen.getByText('写了代码')).toBeInTheDocument()
    // Button disappears after reveal
    expect(screen.queryByText('🔍 查看详情')).not.toBeInTheDocument()
  })

  it('resets reveal state when modal reopens', async () => {
    const { rerender } = render(<EntryModal entry={entry} isOpen={true} onClose={vi.fn()} />)
    await userEvent.click(screen.getByText('🔍 查看详情'))
    expect(screen.getByText('写了代码')).toBeInTheDocument()

    // Close and reopen
    rerender(<EntryModal entry={entry} isOpen={false} onClose={vi.fn()} />)
    rerender(<EntryModal entry={entry} isOpen={true} onClose={vi.fn()} />)
    // Should be reset — detail hidden again
    expect(screen.queryByText('写了代码')).not.toBeInTheDocument()
    expect(screen.getByText('🔍 查看详情')).toBeInTheDocument()
  })

  it('calls onClose when "放生" button clicked', async () => {
    const onClose = vi.fn()
    render(<EntryModal entry={entry} isOpen={true} onClose={onClose} />)
    await userEvent.click(screen.getByText('放生'))
    expect(onClose).toHaveBeenCalled()
  })

  it('calls onClose when overlay clicked', async () => {
    const onClose = vi.fn()
    render(<EntryModal entry={entry} isOpen={true} onClose={onClose} />)
    const overlay = document.querySelector('.bg-bellflower-900\\/25')
    if (overlay) await userEvent.click(overlay)
    expect(onClose).toHaveBeenCalled()
  })

  it('calls onClose on Escape key', async () => {
    const onClose = vi.fn()
    render(<EntryModal entry={entry} isOpen={true} onClose={onClose} />)
    await userEvent.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalled()
  })

  it('locks body overflow when open', () => {
    render(<EntryModal entry={entry} isOpen={true} onClose={vi.fn()} />)
    expect(document.body.style.overflow).toBe('hidden')
  })
})
