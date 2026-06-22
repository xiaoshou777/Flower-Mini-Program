import { useState } from 'react'

interface ChatInputProps {
  onSend: (text: string) => void
  disabled: boolean
}

export default function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [text, setText] = useState('')

  const handleSend = () => {
    const trimmed = text.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setText('')
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex items-end space-x-2 pt-2 border-t border-bellflower-100">
      <textarea
        className="flex-1 border border-bellflower-200 rounded-xl p-2 resize-none focus:outline-none focus:ring-2 focus:ring-bellflower-300 focus:border-transparent text-sm bg-bellflower-50/50 placeholder-bellflower-300"
        rows={2}
        placeholder="输入消息..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
      />
      <button
        onClick={handleSend}
        disabled={disabled || !text.trim()}
        className="py-2 px-4 bg-bellflower-400 text-white rounded-xl hover:bg-bellflower-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-sm shadow-sm"
      >
        发送
      </button>
    </div>
  )
}
