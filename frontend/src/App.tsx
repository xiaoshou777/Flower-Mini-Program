import { useState, useCallback } from 'react'
import type { Entry } from './types'
import ReminderBanner from './components/ReminderBanner'
import InputPanel from './components/InputPanel'
import FishTank from './components/FishTank'
import EntryModal from './components/EntryModal'
import SearchPanel from './components/SearchPanel'
import ChatPanel from './components/ChatPanel'

function App() {
  const [selectedEntry, setSelectedEntry] = useState<Entry | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [fishRefreshTrigger, setFishRefreshTrigger] = useState(0)

  const [inputOpen, setInputOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)

  const handleFishClick = useCallback((entry: Entry) => {
    setSelectedEntry(entry)
    setModalOpen(true)
  }, [])

  const handleSearchEntryClick = useCallback((entry: Entry) => {
    setSelectedEntry(entry)
    setModalOpen(true)
  }, [])

  const handleCloseModal = useCallback(() => {
    setModalOpen(false)
    setFishRefreshTrigger((prev) => prev + 1)
  }, [])

  const handleSubmitSuccess = useCallback(() => {
    setFishRefreshTrigger((prev) => prev + 1)
    setInputOpen(false)
  }, [])

  return (
    <div className="h-screen flex flex-col bg-bellflower-50">
      <ReminderBanner />
      <div className="flex-1 relative overflow-hidden">
        <FishTank
          onFishClick={handleFishClick}
          refreshTrigger={fishRefreshTrigger}
        />

        {/* Floating action buttons */}
        <button
          onClick={() => setInputOpen(true)}
          className="fixed bottom-6 left-6 z-20 px-5 py-3 bg-bellflower-400 text-white rounded-full shadow-dreamy hover:bg-bellflower-500 hover:shadow-dreamy-lg transition-all hover:scale-105 active:scale-95"
        >
          📝 每日三记
        </button>

        <button
          onClick={() => setChatOpen(true)}
          className="fixed bottom-6 right-6 z-20 px-5 py-3 bg-bellflower-400 text-white rounded-full shadow-dreamy hover:bg-bellflower-500 hover:shadow-dreamy-lg transition-all hover:scale-105 active:scale-95"
        >
          💬 小鱼聊天
        </button>

        {/* InputPanel Modal */}
        {inputOpen && (
          <div className="fixed inset-0 z-40 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-bellflower-900/25 backdrop-blur-sm"
              onClick={() => setInputOpen(false)}
            />
            <div className="relative bg-white/95 backdrop-blur-sm rounded-2xl shadow-dreamy-lg max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto z-10">
              <button
                onClick={() => setInputOpen(false)}
                className="absolute top-3 right-3 text-bellflower-300 hover:text-bellflower-500 text-xl leading-none z-10 transition-colors"
                aria-label="关闭"
              >
                ×
              </button>
              <InputPanel onSubmitSuccess={handleSubmitSuccess} />
            </div>
          </div>
        )}

        {/* ChatPanel Modal */}
        {chatOpen && (
          <div className="fixed inset-0 z-40 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-bellflower-900/25 backdrop-blur-sm"
              onClick={() => setChatOpen(false)}
            />
            <div className="relative bg-white/95 backdrop-blur-sm rounded-2xl shadow-dreamy-lg max-w-lg w-full mx-4 h-[80vh] flex flex-col z-10">
              <button
                onClick={() => setChatOpen(false)}
                className="absolute top-3 right-3 text-bellflower-300 hover:text-bellflower-500 text-xl leading-none z-10 transition-colors"
                aria-label="关闭"
              >
                ×
              </button>
              <div className="pt-2">
                <SearchPanel onEntryClick={handleSearchEntryClick} />
              </div>
              <div className="flex-1 overflow-hidden">
                <ChatPanel />
              </div>
            </div>
          </div>
        )}
      </div>

      <EntryModal
        entry={selectedEntry}
        isOpen={modalOpen}
        onClose={handleCloseModal}
      />
    </div>
  )
}

export default App
