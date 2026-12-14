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
    expect(screen.getByText('Colours')).toBeTruthy()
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
    expect(screen.getByText('Colours')).toBeTruthy()
    expect(container.textContent).toContain('—')
  })

  it('shows places as places, the colour as a name', () => {
    const { container } = render(<GameBanner {...base} colourRung={5}
      places={{ overall: { place: 3, of: 9 }, division: { place: 2, of: 4, pool: 'men' } }} flash={null} />)
    expect(container.textContent).toContain('KĀKĀRIKI')
    expect(screen.getByText('Placement')).toBeTruthy()
    expect(container.textContent).toContain('3rd/9')
    expect(container.textContent).toContain('2nd/4')
    expect(container.textContent).toContain("Men's")
  })

  it('names the best and worst event with their colours, no numbers', () => {
    const { container } = render(<GameBanner {...base} colourRung={5} flash={null}
      bestEvent={{ name: 'Deadlift', rung: 8 }} worstEvent={{ name: 'Sprint', rung: 2 }} />)
    expect(screen.getByText('Deadlift')).toBeTruthy()
    expect(screen.getByText('Sprint')).toBeTruthy()
    expect(screen.getByTitle('Best: Deadlift, Parahi')).toBeTruthy()
    expect(screen.getByTitle('Worst: Sprint, Whero')).toBeTruthy()
    expect(container.textContent).not.toMatch(/\d/)
  })
})
