import { useState, useEffect, useRef } from 'react'
import type { Entry } from '../types'
import { getLatestEntries } from '../api/client'
import Fish from './Fish'
import WaveBackground from './WaveBackground'

interface FishTankProps {
  onFishClick: (entry: Entry) => void
  refreshTrigger: number
}

// Deterministic pseudo-random from id
function rand(id: number, seed: number): number {
  const x = Math.sin(id * 127.1 + seed * 311.7) * 43758.5453
  return x - Math.floor(x)
}

function genWaypoints(
  id: number,
  containerW: number,
  containerH: number,
  leftPct: number,
  topPct: number,
): Record<string, string> {
  const margin = 64 // px, enough for largest fish (2.5rem ≈ 40px) + padding
  const startX = (leftPct / 100) * containerW
  const startY = (topPct / 100) * containerH

  // Max distance fish can translate in each direction without leaving viewport
  const maxLeft = Math.max(0, startX - margin)
  const maxRight = Math.max(0, containerW - startX - margin)
  const maxUp = Math.max(0, startY - margin)
  const maxDown = Math.max(0, containerH - startY - margin)

  const props: Record<string, string> = {}
  for (let i = 1; i <= 6; i++) {
    // Random translate within the bounded range for this fish
    const dx = Math.round(rand(id, i * 2) * (maxLeft + maxRight) - maxLeft)
    const dy = Math.round(rand(id, i * 2 + 1) * (maxUp + maxDown) - maxUp)
    props[`--dx${i}`] = `${dx}px`
    props[`--dy${i}`] = `${dy}px`
  }
  return props
}

export default function FishTank({ onFishClick, refreshTrigger }: FishTankProps) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [selectedFishId, setSelectedFishId] = useState<number | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [dims, setDims] = useState({ w: window.innerWidth || 800, h: window.innerHeight || 600 })

  useEffect(() => {
    getLatestEntries(100).then(setEntries)
  }, [refreshTrigger])

  // Track container dimensions for viewport-bounded waypoints
  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const updateSize = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        setDims({ w: rect.width, h: rect.height })
      }
    }
    updateSize()

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => updateSize())
      observer.observe(el)
      return () => observer.disconnect()
    }
  }, [])

  const handleFishClick = (entry: Entry) => {
    setSelectedFishId(entry.id)
    onFishClick(entry)
  }

  // Reset selectedFishId when modal closes (external trigger via refreshTrigger)
  useEffect(() => {
    setSelectedFishId(null)
  }, [refreshTrigger])

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden">
      <WaveBackground />
      {entries.map((entry, index) => {
        const row = Math.floor(index / 10)
        const col = index % 10
        const left = `${col * 9 + 3 + rand(entry.id, 0) * 4}%`
        const top = `${row * 9 + 3 + rand(entry.id, 1) * 4}%`
        const waypoints = genWaypoints(entry.id, dims.w, dims.h, parseFloat(left), parseFloat(top))

        return (
          <span
            key={entry.id}
            style={{ left, top, ...waypoints }}
          >
            <Fish
              entry={entry}
              onClick={handleFishClick}
              isPaused={selectedFishId === entry.id}
            />
          </span>
        )
      })}
    </div>
  )
}
