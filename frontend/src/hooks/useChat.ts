import { useState, useCallback, useRef } from 'react'
import type { ChatMessage } from '../types'
import * as api from '../api/client'

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [streamingText, setStreamingText] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState(false)
  const errorRef = useRef(false)

  const sendMessage = useCallback(async (text: string) => {
    setError(false)
    errorRef.current = false
    setIsStreaming(true)
    setStreamingText('')

    const userMsg: ChatMessage = {
      id: Date.now(),
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    }
    setMessages(prev => [...prev, userMsg])

    let fullContent = ''

    await api.streamChat(
      text,
      (chunk) => {
        fullContent += chunk
        setStreamingText(fullContent)
      },
      (_err) => {
        setError(true)
        errorRef.current = true
        setIsStreaming(false)
        setStreamingText('')
      },
      () => {
        if (errorRef.current) return
        const assistantMsg: ChatMessage = {
          id: Date.now() + 1,
          role: 'assistant',
          content: fullContent,
          created_at: new Date().toISOString(),
        }
        setMessages(prev => [...prev, assistantMsg])
        setIsStreaming(false)
        setStreamingText('')
      }
    )
  }, [])

  const loadHistory = useCallback(async (beforeId?: number) => {
    const history = await api.getChatHistory(50, beforeId)
    setMessages(prev => {
      const existingIds = new Set(prev.map(m => m.id))
      const newMessages = history.filter(m => !existingIds.has(m.id))
      return [...newMessages, ...prev]
    })
  }, [])

  return { messages, streamingText, isStreaming, error, sendMessage, loadHistory }
}
