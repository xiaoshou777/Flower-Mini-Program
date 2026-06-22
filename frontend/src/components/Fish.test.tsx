import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Fish from './Fish'
import type { Entry } from '../types'

const makeEntry = (id: number): Entry => ({
  id,
  date: `2026-06-0${id}`,
  did_today: `did ${id}`,
  diary: `diary ${id}`,
  plan: `plan ${id}`,
  created_at: '',
  updated_at: '',
})

describe('Fish', () => {
  it('renders an emoji', () => {
    render(<Fish entry={makeEntry(1)} onClick={vi.fn()} isPaused={false} />)
    const el = screen.getByRole('button')
    // should contain one of the fish emojis
    expect(['🐟', '🐠', '🐡', '🦈', '🐳', '🐋', '🎏']).toContain(el.textContent)
  })

  it('same id produces same emoji', () => {
    const { container: c1 } = render(<Fish entry={makeEntry(1)} onClick={vi.fn()} isPaused={false} />)
    const { container: c2 } = render(<Fish entry={makeEntry(1)} onClick={vi.fn()} isPaused={false} />)
    const t1 = c1.querySelector('[role="button"]')?.textContent
    const t2 = c2.querySelector('[role="button"]')?.textContent
    expect(t1).toBe(t2)
  })

  it('shows date as title on hover', () => {
    render(<Fish entry={makeEntry(1)} onClick={vi.fn()} isPaused={false} />)
    const el = screen.getByRole('button')
    expect(el.title).toBe('2026-06-01')
  })

  it('applies paused class when isPaused is true', () => {
    const { container } = render(<Fish entry={makeEntry(1)} onClick={vi.fn()} isPaused={true} />)
    const el = container.querySelector('.fish')
    expect(el?.classList.contains('paused')).toBe(true)
  })

  it('no paused class when isPaused is false', () => {
    const { container } = render(<Fish entry={makeEntry(1)} onClick={vi.fn()} isPaused={false} />)
    const el = container.querySelector('.fish')
    expect(el?.classList.contains('paused')).toBe(false)
  })

  it('calls onClick when clicked', async () => {
    const onClick = vi.fn()
    render(<Fish entry={makeEntry(1)} onClick={onClick} isPaused={false} />)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledWith(makeEntry(1))
  })
})
