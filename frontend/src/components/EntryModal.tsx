import { useEffect, useState } from 'react'
import type { Entry } from '../types'

interface EntryModalProps {
  entry: Entry | null
  isOpen: boolean
  onClose: () => void
}

export default function EntryModal({ entry, isOpen, onClose }: EntryModalProps) {
  const [showDetail, setShowDetail] = useState(false)

  // Reset reveal state when modal opens with a new entry
  useEffect(() => {
    if (isOpen) {
      setShowDetail(false)
    }
  }, [isOpen, entry?.id])

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose()
      }
      document.addEventListener('keydown', handleEscape)
      return () => {
        document.body.style.overflow = ''
        document.removeEventListener('keydown', handleEscape)
      }
    }
  }, [isOpen, onClose])

  if (!isOpen || !entry) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-bellflower-900/25 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white/95 backdrop-blur-sm rounded-3xl shadow-dreamy-lg max-w-sm w-full mx-4 p-6 z-10 animate-modal-pop">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-bellflower-300 hover:text-bellflower-500 text-xl leading-none transition-colors"
          aria-label="关闭"
        >
          ×
        </button>

        {/* Date */}
        <p className="text-center text-xs text-bellflower-300 mb-4 tracking-wider">
          {entry.date}
        </p>

        {/* Diary — always visible, main content */}
        <div className="text-center mb-5">
          <p className="text-xs text-bellflower-400 mb-2">💬 一句话日记</p>
          <p className="text-bellflower-700 text-lg leading-relaxed bg-bellflower-50/80 rounded-2xl py-4 px-4">
            {entry.diary}
          </p>
        </div>

        {/* Reveal button or revealed did_today */}
        {!showDetail ? (
          <button
            onClick={() => setShowDetail(true)}
            className="w-full py-2.5 mb-4 bg-bellflower-100 text-bellflower-500 rounded-2xl hover:bg-bellflower-200 transition-all active:scale-95 text-sm font-medium"
          >
            🔍 查看详情
          </button>
        ) : (
          <div className="animate-reveal-down mb-4">
            <p className="text-xs text-bellflower-400 mb-2 text-center">✨ 今天做了什么呢</p>
            <p className="text-bellflower-600 text-sm leading-relaxed bg-bellflower-50/80 rounded-2xl py-3 px-4">
              {entry.did_today}
            </p>
          </div>
        )}

        {/* Release button */}
        <button
          onClick={onClose}
          className="w-full py-2.5 bg-bellflower-100 text-bellflower-600 rounded-2xl hover:bg-bellflower-200 transition-colors text-sm"
        >
          放生
        </button>
      </div>
    </div>
  )
}
