// @vitest-environment jsdom
// The live game's banner names the game colour and never a number
// (Tāne, 14 Dec 2026: colour grades are colour names only).
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import GameBanner from '@/components/play/GameBanner'

afterEach(cleanup)

const base = { startedAt: null, isActive: true, ended: false, onExpired: () => {} }

describe('GameBanner', () => {
  it('names the game colour, with no score', () => {
    render(<GameBanner {...base} colourRung={7} flash={null} />)
    expect(screen.getByText('GAME COLOUR')).toBeTruthy()
    expect(screen.getByText('POROPORO')).toBeTruthy()
    expect(screen.queryByText('COLOUR SCORE')).toBeNull()
  })

  it('shows a rise as one colour name to the next', () => {
    const { container } = render(<GameBanner {...base} colourRung={7} flash={{ from: 6, to: 7 }} />)
    expect(container.textContent).toContain('KAHURANGI')
    expect(container.textContent).toContain('POROPORO')
    expect(container.textContent).not.toMatch(/[67]/)
  })

  it('says live session before any score', () => {
    render(<GameBanner {...base} colourRung={null} flash={null} />)
    expect(screen.getByText('LIVE SESSION')).toBeTruthy()
  })
})
