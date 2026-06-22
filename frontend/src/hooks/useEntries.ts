import { useState, useCallback } from 'react'
import type { Entry, EntryCreate, EntryListResponse, EntrySearchParams } from '../types'
import * as api from '../api/client'

export function useEntries() {
  const [latest, setLatest] = useState<Entry[]>([])
  const [today, setToday] = useState<Entry | null>(null)
  const [searchResult, setSearchResult] = useState<EntryListResponse | null>(null)
  const [loading, setLoading] = useState(false)

  const fetchLatest = useCallback(async () => {
    const data = await api.getLatestEntries(100)
    setLatest(data)
  }, [])

  const fetchToday = useCallback(async () => {
    const data = await api.getTodayEntry()
    setToday(data)
  }, [])

  const search = useCallback(async (params: EntrySearchParams) => {
    setLoading(true)
    const data = await api.searchEntries(params)
    setSearchResult(data)
    setLoading(false)
  }, [])

  const create = useCallback(async (data: EntryCreate) => {
    const entry = await api.createEntry(data)
    setToday(entry)
    await fetchLatest()
    return entry
  }, [fetchLatest])

  const fetchById = useCallback(async (id: number) => {
    return api.getEntryById(id)
  }, [])

  return { latest, today, searchResult, loading, fetchLatest, fetchToday, search, create, fetchById }
}
