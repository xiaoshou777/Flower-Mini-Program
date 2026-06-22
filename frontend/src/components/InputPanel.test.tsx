import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import InputPanel from './InputPanel'
import * as api from '../api/client'

vi.mock('../api/client')

describe('InputPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows submitted state when today entry exists', async () => {
    vi.mocked(api.getTodayEntry).mockResolvedValue({
      id: 1, date: '2026-06-07',
      did_today: 'coding', diary: 'good', plan: 'run',
      created_at: '', updated_at: '',
    })
    render(<InputPanel onSubmitSuccess={vi.fn()} />)
    await waitFor(() => {
      expect(screen.getByText('📝 今日已记录')).toBeInTheDocument()
      expect(screen.getByText('coding')).toBeInTheDocument()
    })
  })

  it('loads draft when no today entry', async () => {
    vi.mocked(api.getTodayEntry).mockResolvedValue(null)
    vi.mocked(api.getDraft).mockResolvedValue({
      did_today: 'draft1', diary: 'draft2', plan: 'draft3',
    })
    render(<InputPanel onSubmitSuccess={vi.fn()} />)
    await waitFor(() => {
      const textareas = screen.getAllByRole('textbox')
      expect(textareas[0]).toHaveValue('draft1')
    })
  })

  it('shows validation errors on empty submit', async () => {
    vi.mocked(api.getTodayEntry).mockResolvedValue(null)
    vi.mocked(api.getDraft).mockResolvedValue({ did_today: '', diary: '', plan: '' })
    render(<InputPanel onSubmitSuccess={vi.fn()} />)
    await waitFor(() => {
      expect(screen.getByText('提交')).toBeInTheDocument()
    })
    await userEvent.click(screen.getByText('提交'))
    expect(screen.getAllByText('请填写此项').length).toBe(3)
  })

  it('calls createEntry on valid submit', async () => {
    vi.mocked(api.getTodayEntry).mockResolvedValue(null)
    vi.mocked(api.getDraft).mockResolvedValue({ did_today: '', diary: '', plan: '' })
    vi.mocked(api.createEntry).mockResolvedValue({
      id: 1, date: '2026-06-07',
      did_today: 'a', diary: 'b', plan: 'c',
      created_at: '', updated_at: '',
    })
    render(<InputPanel onSubmitSuccess={vi.fn()} />)
    await waitFor(() => {
      expect(screen.getByText('提交')).toBeInTheDocument()
    })
    const textareas = screen.getAllByRole('textbox')
    await userEvent.type(textareas[0], 'a')
    await userEvent.type(textareas[1], 'b')
    await userEvent.type(textareas[2], 'c')
    await userEvent.click(screen.getByText('提交'))
    await waitFor(() => {
      expect(api.createEntry).toHaveBeenCalledWith({ did_today: 'a', diary: 'b', plan: 'c' })
    })
  })

  it('shows submitted state after successful submit', async () => {
    vi.mocked(api.getTodayEntry).mockResolvedValue(null)
    vi.mocked(api.getDraft).mockResolvedValue({ did_today: '', diary: '', plan: '' })
    vi.mocked(api.createEntry).mockResolvedValue({
      id: 1, date: '2026-06-07',
      did_today: 'x', diary: 'y', plan: 'z',
      created_at: '', updated_at: '',
    })
    const onSubmitSuccess = vi.fn()
    render(<InputPanel onSubmitSuccess={onSubmitSuccess} />)
    await waitFor(() => {
      expect(screen.getByText('提交')).toBeInTheDocument()
    })
    const textareas = screen.getAllByRole('textbox')
    await userEvent.type(textareas[0], 'x')
    await userEvent.type(textareas[1], 'y')
    await userEvent.type(textareas[2], 'z')
    await userEvent.click(screen.getByText('提交'))
    await waitFor(() => {
      expect(screen.getByText('📝 今日已记录')).toBeInTheDocument()
      expect(onSubmitSuccess).toHaveBeenCalled()
    })
  })

  it('calls saveDraft on save button click', async () => {
    vi.mocked(api.getTodayEntry).mockResolvedValue(null)
    vi.mocked(api.getDraft).mockResolvedValue({ did_today: '', diary: '', plan: '' })
    vi.mocked(api.saveDraft).mockResolvedValue({ did_today: 'a', diary: 'b', plan: '' })
    render(<InputPanel onSubmitSuccess={vi.fn()} />)
    await waitFor(() => {
      expect(screen.getByText('保存草稿')).toBeInTheDocument()
    })
    await userEvent.click(screen.getByText('保存草稿'))
    expect(api.saveDraft).toHaveBeenCalled()
  })

  it('shows 409 error when today already submitted', async () => {
    vi.mocked(api.getTodayEntry).mockResolvedValue(null)
    vi.mocked(api.getDraft).mockResolvedValue({ did_today: '', diary: '', plan: '' })
    vi.mocked(api.createEntry).mockRejectedValue({ status: 409, body: { detail: '今天已经记录过了' } })
    render(<InputPanel onSubmitSuccess={vi.fn()} />)
    await waitFor(() => {
      expect(screen.getByText('提交')).toBeInTheDocument()
    })
    const textareas = screen.getAllByRole('textbox')
    await userEvent.type(textareas[0], 'a')
    await userEvent.type(textareas[1], 'b')
    await userEvent.type(textareas[2], 'c')
    await userEvent.click(screen.getByText('提交'))
    await waitFor(() => {
      expect(screen.getByText('今天已经记录过了')).toBeInTheDocument()
    })
  })
})
