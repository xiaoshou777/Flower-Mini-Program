export interface Entry {
  id: number
  date: string
  did_today: string
  diary: string
  plan: string
  created_at: string
  updated_at: string
}

export interface EntryCreate {
  did_today: string
  diary: string
  plan: string
}

export interface EntryListResponse {
  items: Entry[]
  total: number
  page: number
  page_size: number
}

export interface ChatMessage {
  id: number
  role: 'user' | 'assistant'
  content: string
  created_at: string
}

export interface ChatRequest {
  message: string
}

export interface DraftData {
  did_today: string
  diary: string
  plan: string
}

export interface Reminder {
  date: string
  plan: string
  has_reminder: boolean
}

export interface EntrySearchParams {
  date_from?: string
  date_to?: string
  keyword?: string
  page?: number
  page_size?: number
}
