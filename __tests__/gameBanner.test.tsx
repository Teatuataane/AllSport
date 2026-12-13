// @vitest-environment jsdom
// The live game's banner names the game colour and never a number
// (Tāne, 14 Dec 2026: colour grades are colour names only).
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import GameBanner from '@/components/play/GameBanner'

afterEach(cleanup)

const base = { startedAt: null, isActive: true, ended: false, onExpired: () => {}, places: { overall: null, division: null }, bodyweight: null }

describe('GameBanner', () => {
  it('names the game colour, with no score', () => {
    render(<GameBanner {...base} colourRung={7} flash={null} />)
    expect(screen.getByText('Game colour')).toBeTruthy()
    expect(screen.getByText('POROPORO')).toBeTruthy()
    expect(screen.queryByText('Colour score')).toBeNull()
  })

  it('shows a rise as one colour name to the next', () => {
    const { container } = render(<GameBanner {...base} colourRung={7} flash={{ from: 6, to: 7 }} />)
    expect(container.textContent).toContain('KAHURANGI')
    expect(container.textContent).toContain('POROPORO')
    expect(container.textContent).not.toMatch(/[67]/)
  })

  it('shows a dash before any score', () => {
    const { container } = render(<GameBanner {...base} colourRung={null} flash={null} />)
    expect(screen.getByText('Game colour')).toBeTruthy()
    expect(container.textContent).toContain('—')
  })

  it('shows places as places, the colour as a name', () => {
    const { container } = render(<GameBanner {...base} colourRung={5}
      places={{ overall: { place: 3, of: 9 }, division: { place: 2, of: 4, pool: 'men' } }} flash={null} />)
    expect(container.textContent).toContain('KĀKĀRIKI')
    expect(container.textContent).toContain('3rd')
    expect(container.textContent).toContain("2nd Men's")
  })
})
