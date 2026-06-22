import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ChatPanel from './ChatPanel'
import type { ChatMessage } from '../types'

const mockMessages: ChatMessage[] = [
  { id: 1, role: 'user', content: 'hello', created_at: '' },
  { id: 2, role: 'assistant', content: 'hi there', created_at: '' },
]

let mockState = {
  messages: [] as ChatMessage[],
  streamingText: '',
  isStreaming: false,
  error: false,
  sendMessage: vi.fn(),
  loadHistory: vi.fn(),
}

vi.mock('../hooks/useChat', () => ({
  useChat: () => mockState,
}))

describe('ChatPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockState = {
      messages: [],
      streamingText: '',
      isStreaming: false,
      error: false,
      sendMessage: vi.fn(),
      loadHistory: vi.fn(),
    }
  })

  it('renders user and assistant bubbles with different styles', () => {
    mockState.messages = mockMessages
    render(<ChatPanel />)
    expect(screen.getByText('hello')).toBeInTheDocument()
    expect(screen.getByText('hi there')).toBeInTheDocument()
    // user bubble has bg-bellflower-400
    const userBubble = screen.getByText('hello')
    expect(userBubble.className).toContain('bg-bellflower-400')
    // assistant bubble has bg-bellflower-50 (text is now inside MarkdownText <p>)
    const aiText = screen.getByText('hi there')
    expect(aiText.parentElement?.className).toContain('bg-bellflower-50')
  })

  it('shows streaming text with blinking cursor', () => {
    mockState.isStreaming = true
    mockState.streamingText = 'partial...'
    render(<ChatPanel />)
    expect(screen.getByText('partial...')).toBeInTheDocument()
  })

  it('shows error message when error is true', () => {
    mockState.error = true
    mockState.isStreaming = false
    render(<ChatPanel />)
    expect(screen.getByText('出错了，请重试')).toBeInTheDocument()
  })

  it('calls loadHistory on mount', () => {
    render(<ChatPanel />)
    expect(mockState.loadHistory).toHaveBeenCalled()
  })

  it('calls sendMessage when user types and sends', async () => {
    render(<ChatPanel />)
    const textarea = screen.getByPlaceholderText('输入消息...')
    await userEvent.type(textarea, 'test message')
    await userEvent.click(screen.getByText('发送'))
    expect(mockState.sendMessage).toHaveBeenCalledWith('test message')
  })
})
