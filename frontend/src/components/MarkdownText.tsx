import { Fragment } from 'react'

function renderLine(text: string, key: number): React.ReactNode {
  const parts: React.ReactNode[] = []
  let remaining = text
  let partIndex = 0

  // Process **bold** and *italic*
  while (remaining.length > 0) {
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/)
    const italicMatch = remaining.match(/(?<!\*)\*([^*\n]+?)\*(?!\*)/)

    let match: RegExpMatchArray | null = null
    let type: 'bold' | 'italic' = 'bold'

    if (boldMatch && (!italicMatch || boldMatch.index! <= italicMatch.index!)) {
      match = boldMatch
      type = 'bold'
    } else if (italicMatch) {
      match = italicMatch
      type = 'italic'
    }

    if (match) {
      if (match.index! > 0) {
        parts.push(<Fragment key={`${key}-${partIndex++}`}>{remaining.slice(0, match.index)}</Fragment>)
      }
      if (type === 'bold') {
        parts.push(<strong key={`${key}-${partIndex++}`}>{match[1]}</strong>)
      } else {
        parts.push(<em key={`${key}-${partIndex++}`}>{match[1]}</em>)
      }
      remaining = remaining.slice(match.index! + match[0].length)
    } else {
      parts.push(<Fragment key={`${key}-${partIndex++}`}>{remaining}</Fragment>)
      break
    }
  }

  return <>{parts}</>
}

interface MarkdownTextProps {
  content: string
}

export default function MarkdownText({ content }: MarkdownTextProps) {
  // Normalize line endings and split by double newlines for paragraphs
  const normalized = content.replace(/\r\n/g, '\n')
  const paragraphs = normalized.split(/\n\n+/)

  return (
    <>
      {paragraphs.map((para, pi) => {
        const lines = para.split('\n')

        // Check if this is a list (all lines start with "- " or "* ")
        const isList = lines.every((l) => /^[-*]\s/.test(l.trim()))

        if (isList) {
          return (
            <ul key={pi} className="list-disc list-inside space-y-0.5">
              {lines.map((line, li) => {
                const text = line.trim().replace(/^[-*]\s+/, '')
                return <li key={li}>{renderLine(text, li)}</li>
              })}
            </ul>
          )
        }

        // Regular paragraph
        return (
          <p key={pi} className={pi > 0 ? 'mt-1' : ''}>
            {lines.map((line, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {renderLine(line, li)}
              </Fragment>
            ))}
          </p>
        )
      })}
    </>
  )
}
