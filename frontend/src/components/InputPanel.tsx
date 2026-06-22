import { useState, useEffect } from 'react'
import { getTodayEntry, createEntry, saveDraft, getDraft } from '../api/client'
import type { DraftData } from '../types'

interface InputPanelProps {
  onSubmitSuccess: () => void
}

export default function InputPanel({ onSubmitSuccess }: InputPanelProps) {
  const [didToday, setDidToday] = useState('')
  const [diary, setDiary] = useState('')
  const [plan, setPlan] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [submittedData, setSubmittedData] = useState<DraftData | null>(null)
  const [savedHint, setSavedHint] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState('')

  useEffect(() => {
    getTodayEntry().then((entry) => {
      if (entry) {
        setSubmitted(true)
        setSubmittedData({ did_today: entry.did_today, diary: entry.diary, plan: entry.plan })
      } else {
        getDraft().then((draft) => {
          setDidToday(draft.did_today)
          setDiary(draft.diary)
          setPlan(draft.plan)
        })
      }
    })
  }, [])

  const handleSaveDraft = async () => {
    try {
      await saveDraft({ did_today: didToday, diary, plan })
      setSavedHint(true)
      setTimeout(() => setSavedHint(false), 2000)
    } catch {
      setSubmitError('保存失败，请确认后端已启动')
    }
  }

  const handleSubmit = async () => {
    const newErrors: Record<string, string> = {}
    if (!didToday.trim()) newErrors.didToday = '请填写此项'
    if (!diary.trim()) newErrors.diary = '请填写此项'
    if (!plan.trim()) newErrors.plan = '请填写此项'
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    setSubmitError('')
    try {
      await createEntry({ did_today: didToday, diary, plan })
      setSubmitted(true)
      setSubmittedData({ did_today: didToday, diary, plan })
      onSubmitSuccess()
    } catch (e: unknown) {
      const err = e as { status?: number }
      if (err?.status === 409) {
        setSubmitError('今天已经记录过了')
        setSubmitted(true)
      } else {
        setSubmitError('提交失败，请确认后端已启动')
      }
    }
  }

  if (submitted && submittedData) {
    return (
      <div className="flex flex-col space-y-4 p-5">
        <h2 className="text-lg font-semibold text-bellflower-500">📝 今日已记录</h2>
        <div>
          <label className="block text-sm text-bellflower-400 mb-1">今天做了什么呢</label>
          <p className="text-bellflower-700 bg-bellflower-50 p-3 rounded-xl">{submittedData.did_today}</p>
        </div>
        <div>
          <label className="block text-sm text-bellflower-400 mb-1">一句话日记</label>
          <p className="text-bellflower-700 bg-bellflower-50 p-3 rounded-xl">{submittedData.diary}</p>
        </div>
        <div>
          <label className="block text-sm text-bellflower-400 mb-1">明天想干什么</label>
          <p className="text-bellflower-700 bg-bellflower-50 p-3 rounded-xl">{submittedData.plan}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col space-y-3 p-5">
      <h2 className="text-lg font-semibold text-bellflower-500">📝 每日三记</h2>

      <div>
        <label className="block text-sm text-bellflower-400 mb-1">今天做了什么呢</label>
        <textarea
          className="w-full border border-bellflower-200 rounded-xl p-3 resize-none focus:outline-none focus:ring-2 focus:ring-bellflower-300 focus:border-transparent bg-bellflower-50/40 placeholder-bellflower-300 text-sm text-bellflower-700"
          rows={3}
          value={didToday}
          onChange={(e) => { setDidToday(e.target.value); setErrors(prev => ({ ...prev, didToday: '' })) }}
          placeholder="今天做了什么呢..."
        />
        {errors.didToday && <p className="text-petal-400 text-xs mt-1">{errors.didToday}</p>}
      </div>

      <div>
        <label className="block text-sm text-bellflower-400 mb-1">一句话日记</label>
        <textarea
          className="w-full border border-bellflower-200 rounded-xl p-3 resize-none focus:outline-none focus:ring-2 focus:ring-bellflower-300 focus:border-transparent bg-bellflower-50/40 placeholder-bellflower-300 text-sm text-bellflower-700"
          rows={3}
          value={diary}
          onChange={(e) => { setDiary(e.target.value); setErrors(prev => ({ ...prev, diary: '' })) }}
          placeholder="一句话日记..."
        />
        {errors.diary && <p className="text-petal-400 text-xs mt-1">{errors.diary}</p>}
      </div>

      <div>
        <label className="block text-sm text-bellflower-400 mb-1">明天想干什么</label>
        <textarea
          className="w-full border border-bellflower-200 rounded-xl p-3 resize-none focus:outline-none focus:ring-2 focus:ring-bellflower-300 focus:border-transparent bg-bellflower-50/40 placeholder-bellflower-300 text-sm text-bellflower-700"
          rows={3}
          value={plan}
          onChange={(e) => { setPlan(e.target.value); setErrors(prev => ({ ...prev, plan: '' })) }}
          placeholder="明天想干什么..."
        />
        {errors.plan && <p className="text-petal-400 text-xs mt-1">{errors.plan}</p>}
      </div>

      {submitError && (
        <p className="text-petal-400 text-sm">{submitError}</p>
      )}

      <div className="flex space-x-3">
        <button
          onClick={handleSaveDraft}
          className="flex-1 py-2.5 bg-bellflower-50 text-bellflower-500 rounded-xl hover:bg-bellflower-100 transition-colors text-sm"
        >
          {savedHint ? '已保存 ✓' : '保存草稿'}
        </button>
        <button
          onClick={handleSubmit}
          className="flex-1 py-2.5 bg-bellflower-400 text-white rounded-xl hover:bg-bellflower-500 transition-colors text-sm shadow-sm"
        >
          提交
        </button>
      </div>
    </div>
  )
}
