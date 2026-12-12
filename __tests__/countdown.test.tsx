// @vitest-environment jsdom
// ── Vote countdowns (janitor pass, Dec 2026) ────────────────────────────────
// What this pins:
//   1. The one shared formatter keeps the format the three old copies had.
//   2. <Countdown> ticks by itself and stops once the time is up.
//   3. The Kaiārahi panel and HOME's vote card no longer tick `now` in their
//      own state (that redrew ~1,400 lines every second).

import { describe, it, expect, afterEach, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { render, cleanup, act } from '@testing-library/react'
import { formatCountdown } from '@/lib/countdown'
import Countdown from '@/components/Countdown'

afterEach(() => { cleanup(); vi.useRealTimers() })

const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H

describe('formatCountdown', () => {
  it('shows days without seconds', () => expect(formatCountdown(2 * D + 4 * H + 10 * M + 5 * S)).toBe('2d 4h 10m'))
  it('shows hours with seconds', () => expect(formatCountdown(4 * H + 10 * M + 5 * S)).toBe('4h 10m 5s'))
  it('shows minutes and seconds', () => expect(formatCountdown(10 * M + 5 * S + 999)).toBe('10m 5s'))
  it('is Closed at and past zero', () => {
    expect(formatCountdown(0)).toBe('Closed')
    expect(formatCountdown(-5 * S)).toBe('Closed')
  })
})

describe('<Countdown>', () => {
  it('ticks each second and stops when the time is up', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-13T10:00:00Z'))
    const until = Date.now() + 2 * S
    const { container } = render(<Countdown until={until} prefix="CLOSES IN: " closed="CLOSED" />)
    expect(container.textContent).toBe('CLOSES IN: 0m 2s')

    act(() => { vi.advanceTimersByTime(S) })
    expect(container.textContent).toBe('CLOSES IN: 0m 1s')

    act(() => { vi.advanceTimersByTime(S) })
    expect(container.textContent).toBe('CLOSED')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('draws the closed text without a timer when already past', () => {
    vi.useFakeTimers()
    const { container } = render(<Countdown until={Date.now() - S} />)
    expect(container.textContent).toBe('Closed')
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('no page-wide tick', () => {
  it.each(['app/components/JudgeCard.tsx', 'app/components/VoteCard.tsx'])('%s keeps no per-second now', f => {
    const src = readFileSync(f, 'utf8')
    expect(src).not.toMatch(/setNow\(Date\.now\(\)\)/)
    expect(src).toContain("import Countdown from '@/components/Countdown'")
  })
})
