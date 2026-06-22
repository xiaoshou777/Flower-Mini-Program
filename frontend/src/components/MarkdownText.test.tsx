import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import MarkdownText from './MarkdownText'

describe('MarkdownText', () => {
  it('renders plain text as paragraph', () => {
    const { container } = render(<MarkdownText content="hello world" />)
    expect(container.querySelector('p')).toBeInTheDocument()
    expect(screen.getByText('hello world')).toBeInTheDocument()
  })

  it('renders bold text with ** markers', () => {
    render(<MarkdownText content="hello **bold** world" />)
    const strong = screen.getByText('bold')
    expect(strong.tagName).toBe('STRONG')
    expect(screen.getByText(/hello/)).toBeInTheDocument()
  })

  it('renders italic text with * markers', () => {
    render(<MarkdownText content="hello *italic* world" />)
    const em = screen.getByText('italic')
    expect(em.tagName).toBe('EM')
  })

  it('renders unordered list from - prefixed lines', () => {
    const content = ['- item1', '- item2', '- item3'].join('\n')
    const { container } = render(<MarkdownText content={content} />)
    expect(container.querySelector('ul')).toBeInTheDocument()
    const items = container.querySelectorAll('li')
    expect(items).toHaveLength(3)
    expect(items[0].textContent).toBe('item1')
    expect(items[1].textContent).toBe('item2')
    expect(items[2].textContent).toBe('item3')
  })

  it('renders unordered list from * prefixed lines', () => {
    const content = ['* item1', '* item2'].join('\n')
    const { container } = render(<MarkdownText content={content} />)
    expect(container.querySelector('ul')).toBeInTheDocument()
    expect(container.querySelectorAll('li')).toHaveLength(2)
  })

  it('handles bold inside list items', () => {
    render(<MarkdownText content="- hello **world**" />)
    expect(screen.getByText('world').tagName).toBe('STRONG')
  })

  it('splits double newlines into separate paragraphs', () => {
    const content = ['para1', '', 'para2'].join('\n')
    const { container } = render(<MarkdownText content={content} />)
    const paras = container.querySelectorAll('p')
    expect(paras).toHaveLength(2)
    expect(paras[0].textContent).toBe('para1')
    expect(paras[1].textContent).toBe('para2')
  })

  it('renders single newline as line break within paragraph', () => {
    const content = ['line1', 'line2'].join('\n')
    const { container } = render(<MarkdownText content={content} />)
    expect(container.querySelector('br')).toBeInTheDocument()
  })
})
