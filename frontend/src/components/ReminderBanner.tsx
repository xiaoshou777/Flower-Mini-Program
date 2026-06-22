import { useState, useEffect } from 'react'
import { getReminder } from '../api/client'
import type { Reminder } from '../types'

export default function ReminderBanner() {
  const [reminder, setReminder] = useState<Reminder | null>(null)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    getReminder().then(setReminder)
  }, [])

  if (!reminder || !reminder.has_reminder || !visible) return null

  return (
    <div className="bg-petal-50/80 backdrop-blur-sm border-b border-petal-100 px-4 py-2.5 flex items-center justify-between">
      <span className="text-petal-400 text-sm">
        📋 今天计划：{reminder.plan}
      </span>
      <button
        onClick={() => setVisible(false)}
        className="text-petal-300 hover:text-petal-400 text-xl leading-none ml-4 transition-colors"
        aria-label="关闭提醒"
      >
        ×
      </button>
    </div>
  )
}
