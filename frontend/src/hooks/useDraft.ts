import { useState, useCallback, useEffect } from 'react'
import type { DraftData } from '../types'
import * as api from '../api/client'

const emptyDraft: DraftData = { did_today: '', diary: '', plan: '' }

export function useDraft() {
  const [draft, setDraft] = useState<DraftData>(emptyDraft)
  const [saved, setSaved] = useState(false)

  const loadDraft = useCallback(async () => {
    const data = await api.getDraft()
    setDraft(data)
  }, [])

  const save = useCallback(async (data: DraftData) => {
    const updated = await api.saveDraft(data)
    setDraft(updated)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }, [])

  const clear = useCallback(() => {
    setDraft(emptyDraft)
  }, [])

  useEffect(() => {
    loadDraft()
  }, [loadDraft])

  return { draft, saved, loadDraft, saveDraft: save, clearDraft: clear }
}
