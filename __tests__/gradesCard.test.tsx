// @vitest-environment jsdom
//
// ── YOUR COLOURS (HOME) and the public colours guide ─────────────────────────
// Since the home colours rework, GradesCard is the ONLY place a player's own
// colour detail lives, and it is behind a login. These pin what it says:
//   1. The overall colour is the AVERAGE of the ten (Mā when nothing is held).
//   2. A domain row expands to Event · Your best · Colour.
//   3. The overall carries a proud headline and a second line, and says when
//      the games cap is holding it back. Domain rows carry almost no text.
//   4. No provisional note and no separate bodyweight prompt: grading is live,
//      and a blocked lift says so on its own row (redesign, 2026-09-28).
// And that the colour rules (once /grades, now inside How to Play) are a plain
// server component carrying the whole ladder.

import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup, fireEvent, screen, within } from '@testing-library/react'
import GradesCard from '@/components/GradesCard'
import ColourRules from '@/components/ColourRules'
import HowToPlay from '@/app/how-to-play/page'
import { computePlayerGrades, colourGates, type GradePlayer, type GradeResultRow } from '@/lib/playerGrades'
import { GRADES, gradeForRung } from '@/lib/grading'
import { topSlotRungs, colourBlurb } from '@/lib/colourDisplay'
import { getEventByName } from '@/lib/eventData'
import type { GradeState } from '@/lib/loadGrades'

afterEach(cleanup)

const master: GradePlayer = { division: "Men's", ageYears: 45, gender: 'Male' }
const row = (event_name: string, raw_score: number, extra: Partial<GradeResultRow> = {}): GradeResultRow =>
  ({ event_name, raw_score, weight_kg: null, difficulty_tier: null, ...extra })

function state(opts: {
  held?: Map<number, number>
  results?: GradeResultRow[]
  schemaReady?: boolean
  hasBand?: boolean
  games?: number
  allAwards?: GradeState['allAwards']
  gamesByYear?: Map<number, number>
} = {}): GradeState {
  const games = opts.games ?? 0
  const grades = computePlayerGrades({
    player: master, results: opts.results ?? [], ratings: new Map(), exemptions: new Set(), games,
  })
  const held = opts.held ?? new Map()
  return {
    grades, year: 2027, awards: [], allAwards: opts.allAwards ?? [], held, exemptions: new Set(), hasBand: opts.hasBand ?? true,
    schemaReady: opts.schemaReady ?? true, games, gamesByYear: opts.gamesByYear ?? new Map(),
    gates: colourGates(grades.domains, held),
    workoutsReady: true, disputed: new Map(), complete: true,
  }
}

const pushupDomain = getEventByName('Handstand Pushup')!.domainNumber
const domainName = getEventByName('Handstand Pushup')!.domain

describe('GradesCard', () => {
  it('shows Mā overall, what it means, and the ladder marked at Mā', () => {
    render(<GradesCard state={state()} />)
    expect(screen.getByText('MĀ')).toBeTruthy()
    expect(screen.getByText(colourBlurb(0).line)).toBeTruthy()
    expect(screen.getByText('12 colours to climb')).toBeTruthy()
    expect(screen.getByRole('img', { name: 'Colour: Mā' })).toBeTruthy()
    // The old title and explainer are gone.
    expect(screen.queryByText(/Your colours/i)).toBeNull()
    expect(screen.queryByText(/the average of your best/i)).toBeNull()
  })

  it('names the average of the ten domains, rounded down', () => {
    // 5 × 6 + 5 × 3 = 45 -> 4 (Kōwhai).
    const held = new Map(Array.from({ length: 10 }, (_, i) => [i + 1, i < 5 ? 6 : 3]))
    render(<GradesCard state={state({ held, games: 100 })} />)
    expect(screen.getByText(GRADES[3].name.toUpperCase())).toBeTruthy()
    expect(screen.getByText('Kōwhai earned. The work is showing.')).toBeTruthy()
    expect(screen.getByText('4 colours climbed')).toBeTruthy()
    expect(screen.queryByText(/unlocks at/)).toBeNull()
    // Colour names only: no exact score beside the overall or a domain (Tāne, 14 Dec 2026).
    expect(document.body.textContent).not.toMatch(/\d\.\d/)
  })

  it('caps the overall by games, and says what the games would unlock', () => {
    // Kōwhai (4) on the domains, but 7 games only allows Karaka (3).
    const held = new Map(Array.from({ length: 10 }, (_, i) => [i + 1, 4]))
    render(<GradesCard state={state({ held, games: 7 })} />)
    expect(screen.getByText(GRADES[2].name.toUpperCase())).toBeTruthy()
    expect(screen.getByText(/Kōwhai unlocks at 8 games · you've played 7/)).toBeTruthy()
  })

  it('says one game, not one games, when nobody has played', () => {
    const held = new Map(Array.from({ length: 10 }, (_, i) => [i + 1, 2]))
    render(<GradesCard state={state({ held, games: 0 })} />)
    expect(screen.getByText(/Kiwikiwi unlocks at 1 game · you've played 0/)).toBeTruthy()
  })

  it('expands a domain row to Event · Your best · Colour with the tier name', () => {
    const results = [row('Handstand Pushup', 40001, { difficulty_tier: 'Wall Handstand Pushup' })]
    render(<GradesCard state={state({ results })} />)
    const btn = screen.getAllByRole('button').find(b => b.textContent?.includes(domainName))!
    expect(btn.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByText('Your best')).toBeNull()
    fireEvent.click(btn)
    expect(btn.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Event')).toBeTruthy()
    expect(screen.getByText('Your best')).toBeTruthy()
    expect(screen.getByText('Colour')).toBeTruthy()
    expect(screen.getByText('Wall Handstand Pushup · 1 reps')).toBeTruthy()
    // An unplayed event in the same domain says so rather than showing Mā.
    expect(screen.getAllByText('Not played').length).toBeGreaterThan(0)
    fireEvent.click(btn)
    expect(btn.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByText('Your best')).toBeNull()
  })

  it('never says it is provisional, even on a database without grading', () => {
    const results = [row('Handstand Pushup', 40001, { difficulty_tier: 'Wall Handstand Pushup' })]
    render(<GradesCard state={state({ results, schemaReady: false })} />)
    expect(screen.queryByText(/Provisional/)).toBeNull()
  })

  it('shows the COMPUTED colours before grading is live, and the conferred ones after', () => {
    // Every domain computes to Kākāriki (5) and nothing has been conferred.
    const pre = state({ schemaReady: false, games: 100 })
    pre.grades.domains.forEach(d => { d.rung = 5 })
    render(<GradesCard state={pre} />)
    expect(screen.getByText(GRADES[4].name.toUpperCase())).toBeTruthy()
    cleanup()
    const live = state({ schemaReady: true, games: 100 })
    live.grades.domains.forEach(d => { d.rung = 5 })
    render(<GradesCard state={live} />)
    expect(screen.getByText('MĀ')).toBeTruthy()
  })

  it('has no provisional note once grading is live', () => {
    render(<GradesCard state={state()} />)
    expect(screen.queryByText(/Provisional/)).toBeNull()
  })

  it('keeps domain rows to a name and a colour, and never mentions units', () => {
    render(<GradesCard state={state({ held: new Map([[pushupDomain, 2]]) })} />)
    expect(screen.queryByText(/units/)).toBeNull()
    expect(screen.queryByText(/steps to go|Next /)).toBeNull()
    expect(screen.getByRole('button', { name: `${domainName}, Whero` })).toBeTruthy()
  })

  it('has no separate bodyweight note, and no links of its own', () => {
    render(<GradesCard state={state({ hasBand: false })} />)
    expect(screen.queryByText(/need your bodyweight/)).toBeNull()
    expect(screen.queryByText(/Colours guide|Log a workout/)).toBeNull()
  })

  it('names the best event with its colour when given one', () => {
    const slug = getEventByName('Handstand Pushup')!.slug
    render(<GradesCard state={state()} bestEvent={{ slug, rung: 6 }} />)
    expect(screen.getByText('Handstand Pushup')).toBeTruthy()
    expect(screen.getByText(/Best event/)).toBeTruthy()
  })
})

describe('GradesCard — the ladder and the domain rows', () => {
  /** The thirteen ladder circles, Mā first. */
  const ladderCircles = () => {
    const ladder = screen.getByRole('img', { name: /^Colour: / })
    return Array.from(ladder.querySelectorAll<HTMLElement>('[data-rung]'))
      .map(c => c.querySelector<HTMLElement>('[data-colour]')!)
  }

  it('marks the current colour big, reached colours solid and the rest as rings', () => {
    const held = new Map(Array.from({ length: 10 }, (_, i) => [i + 1, 3]))
    render(<GradesCard state={state({ held, games: 100 })} />)
    expect(screen.getByRole('img', { name: `Colour: ${GRADES[2].name}` })).toBeTruthy()
    const c = ladderCircles()
    expect(c.length).toBe(13)
    expect(c[3].style.width).toBe('18px')
    expect(c[2].style.width).toBe('12px')
    expect(c[0].dataset.colour).toBe('reached')
    expect(c[2].dataset.colour).toBe('reached')
    expect(c[4].dataset.colour).toBe('ahead')
    // A colour ahead is a ring in its OWN colour, not a dimmed grey.
    expect(c[4].style.border).toMatch(/2px solid (#F6E73A|rgb\(246, 231, 58\))/i)
    // Mā is a solid white rung on the ladder, never the empty outline.
    expect(c[0].style.background).not.toBe('transparent')
    // Every circle is round.
    expect(c.every(x => x.style.borderRadius === '50%')).toBe(true)
  })

  it('draws Uenuku as the rainbow and Taniwha black with a white rim', () => {
    const held = new Map(Array.from({ length: 10 }, (_, i) => [i + 1, 12]))
    render(<GradesCard state={state({ held, games: 100 })} />)
    expect(screen.getByRole('img', { name: 'Colour: Taniwha' })).toBeTruthy()
    expect(screen.getByText('Taniwha. The top of AllSport.')).toBeTruthy()
    expect(screen.getByText('Top 1%')).toBeTruthy()
    const c = ladderCircles()
    expect(c[11].style.background).toContain('conic-gradient')
    expect(c[12].style.border).toMatch(/solid (#fff|rgb\(255, 255, 255\))/)
    expect(c.every(x => x.dataset.colour === 'reached')).toBe(true)
  })

  it('never paints a row, and puts a colour circle beside the colour name', () => {
    render(<GradesCard state={state({ held: new Map([[pushupDomain, 2]]) })} />)
    const btn = screen.getByRole('button', { name: `${domainName}, Whero` })
    expect(btn.parentElement!.style.border).toBe('')
    expect(btn.parentElement!.style.background).toBe('')
    const name = within(btn).getByText('Whero')
    const dot = name.querySelector<HTMLElement>('[data-colour="reached"]')!
    expect(dot.style.background).toBe('rgb(234, 71, 66)')
    const ma = screen.getAllByRole('button').find(b => b.getAttribute('aria-label')?.endsWith(', Mā'))!
    expect(within(ma).getByText('Mā').querySelector('[data-colour="empty"]')).toBeTruthy()
  })

  it('shows six circles per row, filled best first from the counted events', () => {
    // 20 push-ups on D4: Hiriwa, Kōura for this Master. Not Uenuku, whose
    // rainbow circle is a gradient rather than one colour.
    const results = [row('Handstand Pushup', 30020, { difficulty_tier: 'Pushup' })]
    const st = state({ results })
    const d = st.grades.domains.find(x => x.domainNumber === pushupDomain)!
    render(<GradesCard state={st} />)
    const btn = screen.getByRole('button', { name: new RegExp(`^${domainName},`) })
    const circles = btn.querySelector('[aria-hidden="true"]')!.children
    expect(circles.length).toBe(d.slots)
    const filled = Array.from(circles).filter(s => (s as HTMLElement).style.background !== 'transparent')
    expect(filled.length).toBe(d.counted.length)
    // Each circle is the colour of its slot, best first.
    const rgb = (hex: string) => `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`
    topSlotRungs(d, st.grades.events).forEach((r, i) => {
      const bg = (circles[i] as HTMLElement).style.background
      if (r === 0) expect(bg).toBe('transparent')
      // The metals (Parahi, Hiriwa, Kōura) are drawn as a sheen, not flat.
      else if (gradeForRung(r).metal) expect(bg).toMatch(/^linear-gradient\(135deg/)
      else expect(bg).toBe(rgb(gradeForRung(r).hex))
    })
  })

  it('says "Needs bodyweight" on the row, beside its circles, when a lift is blocked', () => {
    const st = state()
    st.grades.domains[0].blockedByBodyweight = true
    render(<GradesCard state={st} />)
    const btn = screen.getByRole('button', { name: /^Strength,/ })
    expect(within(btn).getByText('Needs bodyweight')).toBeTruthy()
    expect(btn.getAttribute('aria-label')).toMatch(/, needs bodyweight$/)
    expect(btn.querySelector('[aria-hidden="true"] > span')).toBeTruthy()
  })

  it('keeps the bodyweight notice on a row that already holds a colour', () => {
    const st = state({ held: new Map([[1, 2]]) })
    st.grades.domains[0].blockedByBodyweight = true
    render(<GradesCard state={st} />)
    const btn = screen.getByRole('button', { name: 'Strength, Whero, needs bodyweight' })
    expect(within(btn).getByText('Needs bodyweight')).toBeTruthy()
  })

  it('says "Needs bodyweight" when one lift is blocked even though the domain grades', () => {
    // One non-ratio event (Pause Dips) graded, so the domain is off Mā and
    // blockedByBodyweight is false; a lift scored with no weight still counts.
    const st = state()
    const dl = getEventByName('Deadlift')!.slug
    st.grades.events.get(dl)!.bodyweightBlocked = true
    expect(st.grades.domains[0].blockedByBodyweight).toBeFalsy()
    render(<GradesCard state={st} />)
    const btn = screen.getByRole('button', { name: /^Strength,/ })
    expect(within(btn).getByText('Needs bodyweight')).toBeTruthy()
  })

  it('ignores a blocked lift the player is exempt from', () => {
    const st = state()
    const dl = getEventByName('Deadlift')!.slug
    st.grades.events.get(dl)!.bodyweightBlocked = true
    st.exemptions = new Set([dl])
    render(<GradesCard state={st} />)
    expect(screen.queryByText('Needs bodyweight')).toBeNull()
  })

  it('shows no bodyweight notice on a domain with no blocked lift', () => {
    render(<GradesCard state={state()} />)
    expect(screen.queryByText('Needs bodyweight')).toBeNull()
  })

  it('says "Nothing to grade" on a domain with no gradeable event', () => {
    const st = state()
    st.grades.domains[1] = { ...st.grades.domains[1], slots: 0, counted: [] }
    render(<GradesCard state={st} />)
    const btn = screen.getByRole('button', { name: /, nothing to grade$/ })
    expect(within(btn).getByText('Nothing to grade')).toBeTruthy()
  })

  it('draws no circles for a domain with nothing gradeable', () => {
    const st = state()
    st.grades.domains[1].slots = 0
    st.grades.domains[1].counted = []
    render(<GradesCard state={st} />)
    const name = getEventByName('Handstand')!.domain
    const btn = screen.getByRole('button', { name: new RegExp(`^${name},`) })
    expect(within(btn).queryByText('Needs bodyweight')).toBeNull()
    expect(btn.querySelectorAll('[aria-hidden="true"]').length).toBe(1) // only the chevron
  })

  it('tints every domain icon grey rather than its domain colour', () => {
    const { container } = render(<GradesCard state={state()} />)
    const masks = Array.from(container.querySelectorAll<HTMLElement>('[style*="mask-image"]'))
    expect(masks.length).toBe(10)
    for (const m of masks) expect(m.style.background).toBe('rgb(187, 187, 187)')
  })
})

describe('GradesCard — the ladder track and the colours ahead', () => {
  const ladder = () => screen.getByRole('img', { name: /^Colour: / })
  const circle = (rung: number) =>
    ladder().querySelector<HTMLElement>(`[data-rung="${rung}"] [data-colour]`)!

  it('draws no filled track on Mā, and one on any colour above it', () => {
    render(<GradesCard state={state()} />)
    expect(ladder().querySelector('[data-ladder-fill]')).toBeNull()
    cleanup()
    const held = new Map(Array.from({ length: 10 }, (_, i) => [i + 1, 3]))
    render(<GradesCard state={state({ held, games: 100 })} />)
    expect(ladder().querySelector('[data-ladder-fill]')).toBeTruthy()
  })

  it('keeps Uenuku and Taniwha readable while they are still ahead', () => {
    const held = new Map(Array.from({ length: 10 }, (_, i) => [i + 1, 3]))
    render(<GradesCard state={state({ held, games: 100 })} />)
    expect(circle(11).dataset.colour).toBe('ahead')
    expect(circle(11).style.background).toContain('conic-gradient')
    expect(circle(12).dataset.colour).toBe('ahead')
    expect(circle(12).style.border).toMatch(/dashed/)
  })

  it('names no best event when there is none, or its slug is not on the roster', () => {
    render(<GradesCard state={state()} bestEvent={null} />)
    expect(screen.queryByText(/Best event/)).toBeNull()
    cleanup()
    render(<GradesCard state={state()} bestEvent={{ slug: 'no-such-event', rung: 4 }} />)
    expect(screen.queryByText(/Best event/)).toBeNull()
  })
})

describe('the colour rules (How to Play, once /grades)', () => {
  it('renders as a plain server component with all twelve colours', () => {
    const { container } = render(ColourRules())
    for (const g of GRADES) expect(container.textContent).toContain(g.name)
    expect(container.textContent).toContain('the average of your best 6 events')
    expect(container.textContent).not.toMatch(/training units|What is a unit/i)
  })

  it('opens from How to Play, so the separate page is not needed', () => {
    const { container } = render(HowToPlay())
    expect(container.querySelector('details#colour-rules')?.textContent).toContain('A domain colour')
  })
})

describe('GradesCard ghost marker (Scoring v2 step 2)', () => {
  it('shows last year\'s colour faintly on a domain row, by name', () => {
    render(<GradesCard state={state()} ghost={new Map([[pushupDomain, 5.83]])} />)
    const marks = screen.getAllByTestId('ghost-marker')
    expect(marks).toHaveLength(1)
    expect(marks[0].textContent).toContain('2026: Kākāriki')
    expect(marks[0].textContent).not.toMatch(/\d\.\d/)
    expect(screen.getByRole('button', { name: new RegExp(`^${domainName}.*last year Kākāriki`) })).toBeTruthy()
  })

  it('shows nothing without a last year', () => {
    render(<GradesCard state={state()} />)
    expect(screen.queryAllByTestId('ghost-marker')).toHaveLength(0)
  })
})

describe('colour rework (v0.51.0.0): the metals read apart from Karaka and Kōwhai', () => {
  // CIELAB (D65) distance, enough to pin that the two confusable pairs stay apart.
  const lab = (h: string) => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
      .map(c => (c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92))
    const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047
    const y = r * 0.2126 + g * 0.7152 + b * 0.0722
    const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883
    const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]
  }
  const dist = (a: string, b: string) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]))

  it('keeps Karaka and Parahi, and Kōwhai and Kōura, at least 35 apart', () => {
    expect(dist(gradeForRung(3).hex, gradeForRung(8).hex)).toBeGreaterThan(35)
    expect(dist(gradeForRung(4).hex, gradeForRung(10).hex)).toBeGreaterThan(35)
  })

  it('draws exactly the three metals with a sheen', () => {
    const metals = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(r => gradeForRung(r).metal)
    expect(metals).toEqual([8, 9, 10])
  })
})
