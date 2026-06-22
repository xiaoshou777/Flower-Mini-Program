import type { Entry } from '../types'

const EMOJIS = ['🐟', '🐠', '🐡', '🦈', '🐳', '🐋', '🎏']

interface FishProps {
  entry: Entry
  onClick: (entry: Entry) => void
  isPaused: boolean
}

export default function Fish({ entry, onClick, isPaused }: FishProps) {
  const emoji = EMOJIS[entry.id % EMOJIS.length]
  const fontSize = 1.5 + (entry.id % 11) * 0.1 // 1.5rem ~ 2.5rem
  const duration = 10 + (entry.id % 21) // 10s ~ 30s
  const delay = -(entry.id % 20) // negative delay so animation starts at random position

  return (
    <span
      className={`fish ${isPaused ? 'paused' : ''}`}
      style={{
        animationDuration: `${duration}s`,
        animationDelay: `${delay}s`,
      }}
    >
      <span
        className="fish-emoji"
        style={{ fontSize: `${fontSize}rem` }}
        title={entry.date}
        onClick={() => onClick(entry)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter') onClick(entry) }}
      >
        {emoji}
      </span>
    </span>
  )
}
