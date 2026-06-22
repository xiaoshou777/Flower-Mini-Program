import { useState } from 'react'
import type { Entry, EntrySearchParams } from '../types'
import { searchEntries } from '../api/client'

interface SearchPanelProps {
  onEntryClick: (entry: Entry) => void
}

export default function SearchPanel({ onEntryClick }: SearchPanelProps) {
  const [expanded, setExpanded] = useState(false)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [results, setResults] = useState<Entry[]>([])
  const [total, setTotal] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const handleSearch = async (p = 1) => {
    setLoading(true)
    setSearched(true)
    const params: EntrySearchParams = { page: p, page_size: pageSize }
    if (dateFrom) params.date_from = dateFrom
    if (dateTo) params.date_to = dateTo
    if (keyword.trim()) params.keyword = keyword.trim()

    const res = await searchEntries(params)
    setResults(res.items)
    setTotal(res.total)
    setPage(res.page)
    setPageSize(res.page_size)
    setLoading(false)
  }

  const handleReset = () => {
    setDateFrom('')
    setDateTo('')
    setKeyword('')
    setResults([])
    setTotal(0)
    setPage(1)
    setSearched(false)
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="border-b border-bellflower-100">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left px-4 py-2 text-sm text-bellflower-400 hover:bg-bellflower-50/50 flex items-center justify-between transition-colors"
      >
        <span>🔍 搜索日记</span>
        <span className="text-xs">{expanded ? '收起 ▲' : '展开 ▼'}</span>
      </button>

      {expanded && (
        <div className="px-4 pb-3 space-y-2">
          <div className="flex space-x-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="flex-1 border border-bellflower-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-bellflower-300"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="flex-1 border border-bellflower-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-bellflower-300"
            />
          </div>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="关键词搜索..."
            className="w-full border border-bellflower-200 rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-bellflower-300 placeholder-bellflower-300"
          />
          <div className="flex space-x-2">
            <button
              onClick={() => handleSearch(1)}
              disabled={loading}
              className="flex-1 py-1 bg-bellflower-400 text-white rounded-lg text-xs hover:bg-bellflower-500 disabled:opacity-40 transition-colors"
            >
              搜索
            </button>
            <button
              onClick={handleReset}
              className="flex-1 py-1 bg-bellflower-50 text-bellflower-500 rounded-lg text-xs hover:bg-bellflower-100 transition-colors"
            >
              重置
            </button>
          </div>

          {loading && <p className="text-xs text-bellflower-300 text-center">搜索中...</p>}

          {searched && !loading && results.length === 0 && (
            <p className="text-xs text-bellflower-300 text-center">没有找到匹配的日记</p>
          )}

          {results.length > 0 && (
            <div>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {results.map((entry) => (
                  <button
                    key={entry.id}
                    onClick={() => onEntryClick(entry)}
                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-bellflower-50 border border-bellflower-50 transition-colors"
                  >
                    <div className="text-xs font-medium text-bellflower-600">{entry.date}</div>
                    <div className="text-xs text-bellflower-400 truncate">
                      {entry.did_today.slice(0, 30)}{entry.did_today.length > 30 ? '...' : ''}
                    </div>
                  </button>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs text-bellflower-400">
                  <button
                    onClick={() => handleSearch(page - 1)}
                    disabled={page <= 1}
                    className="hover:text-bellflower-600 disabled:opacity-30 transition-colors"
                  >
                    上一页
                  </button>
                  <span>第 {page} 页，共 {totalPages} 页</span>
                  <button
                    onClick={() => handleSearch(page + 1)}
                    disabled={page >= totalPages}
                    className="hover:text-bellflower-600 disabled:opacity-30 transition-colors"
                  >
                    下一页
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
