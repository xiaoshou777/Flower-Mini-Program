import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import {
  createEntry,
  searchEntries,
  getTodayEntry,
  streamChat,
  ApiError,
} from './client'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())

describe('createEntry', () => {
  it('returns parsed JSON on 201', async () => {
    server.use(
      http.post('/api/entries', async ({ request }) => {
        const body = await request.json() as Record<string, string>
        return HttpResponse.json(
          { id: 1, date: '2026-06-07', ...body, created_at: '', updated_at: '' },
          { status: 201 }
        )
      })
    )
    const entry = await createEntry({ did_today: 'A', diary: 'B', plan: 'C' })
    expect(entry.id).toBe(1)
    expect(entry.did_today).toBe('A')
  })

  it('throws ApiError with status 409 on conflict', async () => {
    server.use(
      http.post('/api/entries', () =>
        HttpResponse.json({ detail: '今天已经记录过了' }, { status: 409 })
      )
    )
    let caught: ApiError | null = null
    try {
      await createEntry({ did_today: 'A', diary: 'B', plan: 'C' })
    } catch (e) {
      caught = e as ApiError
    }
    expect(caught).not.toBeNull()
    expect(caught!.status).toBe(409)
  })
})

describe('searchEntries', () => {
  it('appends query params to URL', async () => {
    let requestedUrl = ''
    server.use(
      http.get('/api/entries', ({ request }) => {
        requestedUrl = request.url
        return HttpResponse.json({ items: [], total: 0, page: 1, page_size: 20 })
      })
    )
    await searchEntries({ keyword: '运动', page: 2, page_size: 10 })
    const url = new URL(requestedUrl)
    expect(url.searchParams.get('keyword')).toBe('运动')
    expect(url.searchParams.get('page')).toBe('2')
    expect(url.searchParams.get('page_size')).toBe('10')
  })
})

describe('getTodayEntry', () => {
  it('returns null on empty 200 response', async () => {
    server.use(
      http.get('/api/entries/today', () => new HttpResponse('null', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
    )
    const result = await getTodayEntry()
    expect(result).toBeNull()
  })
})

describe('streamChat', () => {
  it('calls onChunk for content events and onDone on [DONE]', async () => {
    const encoder = new TextEncoder()
    server.use(
      http.post('/api/chat', () => {
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(encoder.encode('data: {"content":"你好"}\n\n'))
            controller.enqueue(encoder.encode('data: {"content":"世界"}\n\n'))
            controller.enqueue(encoder.encode('data: [DONE]\n\n'))
            controller.close()
          },
        })
        return new HttpResponse(stream, {
          headers: { 'Content-Type': 'text/event-stream' },
        })
      })
    )

    const chunks: string[] = []
    let doneCalled = false
    await streamChat(
      'hello',
      (text) => chunks.push(text),
      () => {},
      () => { doneCalled = true }
    )
    expect(chunks).toEqual(['你好', '世界'])
    expect(doneCalled).toBe(true)
  })

  it('calls onError on error event', async () => {
    const encoder = new TextEncoder()
    server.use(
      http.post('/api/chat', () => {
        const stream = new ReadableStream({
          start(controller) {
            controller.enqueue(encoder.encode('data: {"error":"出错了，请重试"}\n\n'))
            controller.close()
          },
        })
        return new HttpResponse(stream, {
          headers: { 'Content-Type': 'text/event-stream' },
        })
      })
    )

    let errorMsg = ''
    await streamChat(
      'hello',
      () => {},
      (err) => { errorMsg = err },
      () => {}
    )
    expect(errorMsg).toBe('出错了，请重试')
  })
})
