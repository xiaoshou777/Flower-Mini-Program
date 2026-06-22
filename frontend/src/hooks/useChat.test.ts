import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useChat } from './useChat'
import * as api from '../api/client'

vi.mock('../api/client')

describe('useChat', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('sendMessage adds user message immediately', async () => {
    vi.mocked(api.streamChat).mockImplementation(
      async (_msg, onChunk, _onErr, onDone) => {
        onChunk('你好')
        onDone()
      }
    )

    const { result } = renderHook(() => useChat())
    await act(async () => {
      await result.current.sendMessage('你好')
    })

    const userMsgs = result.current.messages.filter(m => m.role === 'user')
    expect(userMsgs.length).toBe(1)
    expect(userMsgs[0].content).toBe('你好')
  })

  it('streaming updates streamingText and adds assistant message on done', async () => {
    vi.mocked(api.streamChat).mockImplementation(
      async (_msg, onChunk, _onErr, onDone) => {
        onChunk('Hello ')
        onChunk('World')
        onDone()
      }
    )

    const { result } = renderHook(() => useChat())
    await act(async () => {
      await result.current.sendMessage('hi')
    })

    await waitFor(() => {
      expect(result.current.messages.length).toBe(2)
    })
    const assistantMsg = result.current.messages.find(m => m.role === 'assistant')
    expect(assistantMsg).toBeDefined()
    expect(assistantMsg!.content).toBe('Hello World')
  })

  it('error sets error state', async () => {
    vi.mocked(api.streamChat).mockImplementation(
      async (_msg, _onChunk, onErr, _onDone) => {
        onErr('出错了，请重试')
      }
    )

    const { result } = renderHook(() => useChat())
    await act(async () => {
      await result.current.sendMessage('hi')
    })

    expect(result.current.error).toBe(true)
  })
})
