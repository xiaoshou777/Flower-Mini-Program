import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SearchPanel from './SearchPanel'
import * as api from '../api/client'
import type { Entry } from '../types'

vi.mock('../api/client')

const makeEntry = (id: number): Entry => ({
  id,
  date: `2026-06-0${id}`,
  did_today: `did something interesting ${id}`,
  diary: `diary ${id}`,
  plan: `plan ${id}`,
  created_at: '',
  updated_at: '',
})

describe('SearchPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('starts collapsed', () => {
    render(<SearchPanel onEntryClick={vi.fn()} />)
    expect(screen.queryByPlaceholderText('关键词搜索...')).not.toBeInTheDocument()
  })

  it('expands on click', async () => {
    render(<SearchPanel onEntryClick={vi.fn()} />)
    await userEvent.click(screen.getByText(/搜索日记/))
    expect(screen.getByPlaceholderText('关键词搜索...')).toBeInTheDocument()
  })

  it('searches with keyword and shows results', async () => {
    vi.mocked(api.searchEntries).mockResolvedValue({
      items: [makeEntry(1), makeEntry(2)],
      total: 2,
      page: 1,
      page_size: 20,
    })
    render(<SearchPanel onEntryClick={vi.fn()} />)
    await userEvent.click(screen.getByText(/搜索日记/))
    await userEvent.type(screen.getByPlaceholderText('关键词搜索...'), '运动')
    await userEvent.click(screen.getByText('搜索'))
    await waitFor(() => {
      expect(api.searchEntries).toHaveBeenCalledWith(
        expect.objectContaining({ keyword: '运动', page: 1, page_size: 20 })
      )
      expect(screen.getByText(/did something interesting 1/)).toBeInTheDocument()
    })
  })

  it('shows empty message when no results', async () => {
    vi.mocked(api.searchEntries).mockResolvedValue({
      items: [], total: 0, page: 1, page_size: 20,
    })
    render(<SearchPanel onEntryClick={vi.fn()} />)
    await userEvent.click(screen.getByText(/搜索日记/))
    await userEvent.click(screen.getByText('搜索'))
    await waitFor(() => {
      expect(screen.getByText('没有找到匹配的日记')).toBeInTheDocument()
    })
  })

  it('calls onEntryClick when result clicked', async () => {
    const entry = makeEntry(1)
    vi.mocked(api.searchEntries).mockResolvedValue({
      items: [entry], total: 1, page: 1, page_size: 20,
    })
    const onEntryClick = vi.fn()
    render(<SearchPanel onEntryClick={onEntryClick} />)
    await userEvent.click(screen.getByText(/搜索日记/))
    await userEvent.click(screen.getByText('搜索'))
    await waitFor(() => {
      expect(screen.getByText(/did something interesting 1/)).toBeInTheDocument()
    })
    await userEvent.click(screen.getByText(/did something interesting 1/))
    expect(onEntryClick).toHaveBeenCalledWith(entry)
  })

  it('resets form and clears results', async () => {
    vi.mocked(api.searchEntries).mockResolvedValue({
      items: [makeEntry(1)], total: 1, page: 1, page_size: 20,
    })
    render(<SearchPanel onEntryClick={vi.fn()} />)
    await userEvent.click(screen.getByText(/搜索日记/))
    await userEvent.type(screen.getByPlaceholderText('关键词搜索...'), 'test')
    await userEvent.click(screen.getByText('搜索'))
    await waitFor(() => {
      expect(screen.getByText(/did something interesting 1/)).toBeInTheDocument()
    })
    await userEvent.click(screen.getByText('重置'))
    expect(screen.getByPlaceholderText('关键词搜索...')).toHaveValue('')
  })
})
