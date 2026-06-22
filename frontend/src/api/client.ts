import type {
  Entry,
  EntryCreate,
  EntryListResponse,
  EntrySearchParams,
  ChatMessage,
  DraftData,
  Reminder,
} from '../types'

class ApiError extends Error {
  status: number
  body: unknown

  constructor(status: number, body: unknown) {
    super(`API error ${status}`)
    this.status = status
    this.body = body
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new ApiError(res.status, body)
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

export async function createEntry(data: EntryCreate): Promise<Entry> {
  return request<Entry>('/api/entries', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function getTodayEntry(): Promise<Entry | null> {
  const res = await fetch('/api/entries/today')
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => null))
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

export async function searchEntries(
  params: EntrySearchParams
): Promise<EntryListResponse> {
  const searchParams = new URLSearchParams()
  if (params.date_from) searchParams.set('date_from', params.date_from)
  if (params.date_to) searchParams.set('date_to', params.date_to)
  if (params.keyword) searchParams.set('keyword', params.keyword)
  if (params.page) searchParams.set('page', String(params.page))
  if (params.page_size) searchParams.set('page_size', String(params.page_size))

  const qs = searchParams.toString()
  return request<EntryListResponse>(`/api/entries${qs ? `?${qs}` : ''}`)
}

export async function getLatestEntries(limit = 100): Promise<Entry[]> {
  return request<Entry[]>(`/api/entries/latest?limit=${limit}`)
}

export async function getEntryById(id: number): Promise<Entry> {
  return request<Entry>(`/api/entries/${id}`)
}

export async function getDraft(): Promise<DraftData> {
  return request<DraftData>('/api/draft')
}

export async function saveDraft(data: DraftData): Promise<DraftData> {
  return request<DraftData>('/api/draft', {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function getReminder(): Promise<Reminder> {
  return request<Reminder>('/api/reminder')
}

export async function getChatHistory(
  limit = 50,
  beforeId?: number
): Promise<ChatMessage[]> {
  const params = new URLSearchParams()
  params.set('limit', String(limit))
  if (beforeId) params.set('before_id', String(beforeId))
  return request<ChatMessage[]>(`/api/chat/history?${params.toString()}`)
}

export async function streamChat(
  message: string,
  onChunk: (text: string) => void,
  onError: (err: string) => void,
  onDone: () => void
): Promise<void> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  })

  if (!res.ok || !res.body) {
    onError('出错了，请重试')
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const payload = line.slice(6).trim()
      if (payload === '[DONE]') {
        onDone()
        return
      }
      try {
        const parsed = JSON.parse(payload)
        if (parsed.content) {
          onChunk(parsed.content)
        } else if (parsed.error) {
          onError(parsed.error)
          return
        }
      } catch {
        // skip unparseable lines
      }
    }
  }

  onDone()
}

export { ApiError }
