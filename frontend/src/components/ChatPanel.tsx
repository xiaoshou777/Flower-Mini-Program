import { useEffect, useRef } from 'react'
import { useChat } from '../hooks/useChat'
import ChatInput from './ChatInput'
import MarkdownText from './MarkdownText'

export default function ChatPanel() {
  const { messages, streamingText, isStreaming, error, sendMessage, loadHistory } = useChat()
  const bottomRef = useRef<HTMLDivElement>(null)
  const loadedRef = useRef(false)

  useEffect(() => {
    if (!loadedRef.current) {
      loadedRef.current = true
      loadHistory()
    }
  }, [loadHistory])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingText])

  const earliestId = messages.length > 0 ? messages[0].id : undefined

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto space-y-3 p-3">
        {earliestId && (
          <button
            onClick={() => loadHistory(earliestId)}
            className="w-full text-center text-xs text-bellflower-400 hover:text-bellflower-600 py-1 transition-colors"
          >
            加载更多
          </button>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                msg.role === 'user'
                  ? 'bg-bellflower-400 text-white shadow-sm'
                  : 'bg-bellflower-50 text-bellflower-700'
              }`}
            >
              {msg.role === 'assistant' ? (
                <MarkdownText content={msg.content} />
              ) : (
                msg.content
              )}
            </div>
          </div>
        ))}

        {isStreaming && (
          <div className="flex justify-start">
            <div className="max-w-[80%] rounded-2xl px-3 py-2 text-sm bg-bellflower-50 text-bellflower-700">
              <MarkdownText content={streamingText || ''} />
              <span className="inline-block w-1.5 h-4 bg-bellflower-300 ml-0.5 animate-pulse align-middle" />
            </div>
          </div>
        )}

        {error && !isStreaming && (
          <div className="flex justify-start">
            <div className="max-w-[80%] rounded-2xl px-3 py-2 text-sm bg-petal-50 text-petal-400">
              出错了，请重试
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className="px-3 pb-3">
        <ChatInput onSend={sendMessage} disabled={isStreaming} />
      </div>
    </div>
  )
}
