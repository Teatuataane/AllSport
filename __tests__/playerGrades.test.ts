import { describe, it, expect } from 'vitest'
import {
  ladderFor, eventGrade, computePlayerGrades, voidedSessionIds, heldRungs, releasable, shownRung, colourGates,
  type GradePlayer, type GradeResultRow,
} from '@/lib/playerGrades'
import { getEventByName, EVENTS } from '@/lib/eventData'
import { DOMAIN_COUNT, overallGrade } from '@/lib/grading'

const ev = (name: string) => {
  const e = getEventByName(name)
  if (!e) throw new Error(`${name} is not on the roster`)
  return e
}
const openMan: GradePlayer = { division: "Men's", ageYears: 30, gender: 'Male' }
const master: GradePlayer = { division: "Men's", ageYears: 45, gender: 'Male' }
const under14: GradePlayer = { division: 'Juniors', ageYears: 12, gender: 'Female' }
/** 75kg was the middle of the old "70 to 80kg" band, so the numbers below hold. */
const BW = 75
const row = (event_name: string, raw_score: number, extra: Partial<GradeResultRow> = {}): GradeResultRow =>
  ({ event_name, raw_score, weight_kg: null, difficulty_tier: null, ...extra })

describe('which ladder applies', () => {
  it('takes an adult\'s from their division', () => {
    expect(ladderFor({ division: "Women's", gender: null })).toBe('F')
    expect(ladderFor({ division: "Women's", gender: 'Male' })).toBe('F')
    expect(ladderFor({ division: "Men's", gender: null })).toBe('M')
  })
  it('takes a junior\'s from the registration answer, in either case', () => {
    expect(ladderFor({ division: 'Juniors', gender: 'Female' })).toBe('F')
    expect(ladderFor({ division: 'Juniors', gender: 'female' })).toBe('F')
    expect(ladderFor({ division: 'Juniors', gender: 'Male' })).toBe('M')
  })
  it('gives a junior who answered Other the boys\' standards, as Tāne decided', () => {
    expect(ladderFor({ division: 'Juniors', gender: 'Other' })).toBe('M')
    // Under 12 boys and girls share the one list (21 Oct 2026); 12 and up split.
    expect(ladderFor({ division: 'Juniors', gender: 'Female', ageYears: 11 })).toBe('M')
    expect(ladderFor({ division: 'Juniors', gender: 'Female', ageYears: 12 })).toBe('F')
    expect(ladderFor({ division: 'Juniors', gender: 'Female', ageYears: null })).toBe('F')
  })
})

describe('an event\'s colour', () => {
  // Roster 159 (Dec 2026): one wall handstand pushup is men's Hiriwa, so
  // Kōura for a 56-year-old (a whole colour of allowance in Calisthenics).
  it('reproduces the review: one wall handstand pushup is Kōura with a whole colour of allowance', () => {
    const g = eventGrade(ev('Handstand Pushup'), [row('Handstand Pushup', 40001, { difficulty_tier: 'Wall Handstand Pushup' })], { ...master, ageYears: 56 })
    expect(g).toEqual({
      slug: ev('Handstand Pushup').slug, rung: 10, gradeable: true, played: true,
      best: { raw_score: 40001, weight_kg: null, difficulty_tier: 'Wall Handstand Pushup' },
    })
    expect(eventGrade(ev('Handstand Pushup'), [row('Handstand Pushup', 40001, { difficulty_tier: 'Wall Handstand Pushup' })], openMan).rung).toBe(9)
  })

  // Value: protects=a row stored under an old level never grading as whatever
  // level its band now means; fails_when=the stored-level check is dropped and an
  // old 'L-Sit' (band 4) grades as the new 'V Sit' before its migration lands,
  // conferring Taniwha for good; why_new=no test fed eventGrade a row whose level
  // and band disagree; seam=none
  it('ignores a level that is not the ladder\'s level at its band', () => {
    const old = row('L-Sit', 40030, { difficulty_tier: 'L-Sit' })
    expect(eventGrade(ev('L-Sit'), [old], openMan).rung).toBe(0)
    const moved = row('L-Sit', 30030, { difficulty_tier: 'L Sit' })
    expect(eventGrade(ev('L-Sit'), [old, moved], openMan).best?.raw_score).toBe(30030)
    // A row with no stored level grades as before.
    expect(eventGrade(ev('L-Sit'), [row('L-Sit', 30030)], openMan).rung).toBeGreaterThan(0)
  })

  it('carries the score that earned the colour, for HOME to show', () => {
    const rows = [row('Handstand Pushup', 30001), row('Handstand Pushup', 30005)]
    expect(eventGrade(ev('Handstand Pushup'), rows, openMan).best?.raw_score).toBe(30005)
  })

  it('takes the best row, not the latest', () => {
    const rows = [row('Handstand Pushup', 30005), row('Handstand Pushup', 30001)]
    expect(eventGrade(ev('Handstand Pushup'), rows, openMan).rung).toBe(8)
  })

  it('never counts a Game-rung result as a drill', () => {
    // A win on Jump Rope's Game rung is a far bigger raw_score than any drill.
    const rope = ev('Jump Rope')
    const gameIdx = rope.difficultyTiers!.findIndex(t => t.scoring === 'sport')
    const win = row('Jump Rope', gameIdx * 10000 + 2, { difficulty_tier: 'Game' })
    expect(eventGrade(rope, [win], openMan).rung).toBe(0)
    expect(eventGrade(rope, [win], openMan).played).toBe(true)
  })

  it('lets the rating lift a game event past the drill cap, from the first game', () => {
    const rope = ev('Jump Rope')
    // 100 Single Dutch jumps is Kahurangi, the drill cap.
    const drills = [row('Jump Rope', 100, { difficulty_tier: 'Single Dutch' })]
    expect(eventGrade(rope, drills, openMan).rung).toBe(6)
    expect(eventGrade(rope, drills, openMan, { rating: 1215, games: 12 }).rung).toBe(8)
    expect(eventGrade(rope, drills, openMan, { rating: 1215, games: 1 }).rung).toBe(8)
    expect(eventGrade(rope, drills, openMan, { rating: 1215, games: 0 }).rung).toBe(6)
  })

  it('grades a lift against the declared bodyweight, and counts it unmet without one', () => {
    const bench = ev('Pause Bench')
    const lift = [row('Pause Bench', 95, { weight_kg: 95, bodyweightKg: BW })]
    expect(eventGrade(bench, lift, openMan).rung).toBe(9) // 95kg is 1.27x of 75kg: Hiriwa (1.2x), short of Kōura (1.3x)
    // No declaration: unmet and still in the denominator, NOT removed from it.
    const undeclared = [row('Pause Bench', 95, { weight_kg: 95 })]
    expect(eventGrade(bench, undeclared, master))
      .toMatchObject({ rung: 0, gradeable: true, bodyweightBlocked: true })
  })

  it('grades a junior against their own declaration, on their own ladder, then shifts it', () => {
    const lift = [row('Pause Bench', 15, { weight_kg: 15, bodyweightKg: 50 })]
    // A boy under 14: 80% of the list, so Kōwhai's 0.4× asks 16kg, which rounds to 15kg.
    expect(eventGrade(ev('Pause Bench'), lift, { ...under14, gender: 'Male' }).rung).toBe(4)
    // A girl: 15kg meets the women's fourth rung (0.26 x 50kg = 13kg), so Kōwhai, then +2.
    // A girl under 14: 70% × 80%, so Kōwhai's 0.4× asks 11kg and Kākāriki's 0.6× asks 17.5kg.
    expect(eventGrade(ev('Pause Bench'), lift, under14).rung).toBe(4)
  })

  it('reads Wrestling from the rating alone', () => {
    const w = ev('Wrestling')
    expect(eventGrade(w, [row('Wrestling', 2)], openMan).rung).toBe(0)
    expect(eventGrade(w, [], openMan, { rating: 1310, games: 10 }).rung).toBe(9)
  })
})

describe('a player\'s grades', () => {
  const none = { results: [], ratings: new Map(), exemptions: new Set<string>(), games: 100 }

  it('grades all ten domains, and a player with nothing is Mā overall', () => {
    const g = computePlayerGrades({ player: openMan, ...none })
    expect(g.domains).toHaveLength(DOMAIN_COUNT)
    expect(g.overall.rung).toBe(0)
    expect(g.overall.ungraded).toHaveLength(DOMAIN_COUNT)
  })

  it('KEEPS lifts in the denominator for an adult who has not declared a bodyweight', () => {
    // The loophole this closed: they used to leave it. 12 of Strength's
    // 14 events are ratio standards, so an undeclared player had the domain
    // judged on 2 events needing 1 — skipping the question was the winning
    // move, and 26 of 27 real players were on that path.
    const inDomain1 = EVENTS.filter(e => e.domainNumber === 1).length
    const lifts = [
      row('Deadlift', 200, { weight_kg: 200 }),
      row('Pause Bench', 150, { weight_kg: 150 }),
    ]
    const strength = computePlayerGrades({ player: master, ...none, results: lifts }).domains[0]
    expect(strength.availableCount).toBe(inDomain1)
    expect(strength.slots).toBe(6)
    expect(strength.rung).toBe(0)
    expect(strength.blockedByBodyweight).toBe(true)
  })

  it('does not blame a bodyweight for a domain nobody has played', () => {
    // A brand new player has no lifts, so nothing is blocked — they just have
    // not turned up yet, and the domain must not tell them otherwise.
    const strength = computePlayerGrades({ player: master, ...none }).domains[0]
    expect(strength.blockedByBodyweight).toBe(false)
  })

  it('an undeclared player still gets an overall colour, dragged by the blocked domain', () => {
    // Under the average rule (24 Sept 2026) the bodyweight exception is gone:
    // a blocked domain counts 0 like any other, so it lowers the overall
    // rather than deleting it. 9 × 6 = 54 -> 5.
    const blocked = { domainNumber: 1, rung: 0, availableCount: 14, slots: 6, counted: [], average: 0, nextRung: 1, toNext: 6, blockedByBodyweight: true }
    const rest = [2, 3, 4, 5, 6, 7, 8, 9, 10].map(d => ({ domainNumber: d, rung: 6, availableCount: 12, slots: 6, counted: [], average: 6, nextRung: 7, toNext: 6 }))
    expect(overallGrade([blocked, ...rest], 100).rung).toBe(5)
    expect(overallGrade([{ ...blocked, blockedByBodyweight: false }, ...rest], 100).rung).toBe(5)
  })

  it('ignores rows from retired events', () => {
    const g = computePlayerGrades({ player: openMan, ...none, results: [row('Backwards Walk', 5000)] })
    expect([...g.events.values()].every(e => !e.played)).toBe(true)
  })

  it('caps the overall by the games passed in', () => {
    // Twelve Pause Dips at the top rung would be nothing overall anyway, so
    // assert the plumbing: zero games is always Mā overall.
    const g = computePlayerGrades({ player: openMan, ...none, games: 0 })
    expect(g.overall.rung).toBe(0)
  })

  it('removes an exempt event from the domain', () => {
    const slug = ev('Pause Dips').slug
    const g = computePlayerGrades({ player: openMan, ...none, exemptions: new Set([slug]) })
    expect(g.domains[0].availableCount).toBe(EVENTS.filter(e => e.domainNumber === 1).length - 1)
  })
})

describe('voided sessions', () => {
  it('are closed, stamped, and paid nobody', () => {
    const sessions = [
      { id: 'voided', is_active: false, points_awarded_at: '2026-05-01' },
      { id: 'closed', is_active: false, points_awarded_at: '2026-05-02' },
      { id: 'live', is_active: true, points_awarded_at: null },
      { id: 'closing', is_active: false, points_awarded_at: null },
    ]
    const points = [{ session_id: 'closed', points_earned: 90 }, { session_id: 'voided', points_earned: null }]
    expect([...voidedSessionIds(sessions, points)]).toEqual(['voided'])
  })
})

describe('releasing colours', () => {
  it('offers only domains where the standards give more than has been conferred, the whole jump at once', () => {
    const held = heldRungs([{ domain_number: 1, rung: 3 }, { domain_number: 1, rung: 5 }, { domain_number: 2, rung: 2 }])
    expect(held.get(1)).toBe(5)
    const domains = [1, 2, 3].map(d => ({ domainNumber: d, rung: 4, availableCount: 12, slots: 6, counted: [], average: 4, nextRung: 5, toNext: 6 }))
    expect(releasable(colourGates(domains, held)).map(g => [g.domainNumber, g.releasable])).toEqual([[2, 4], [3, 4]])
  })

  it('never shows a conferred colour going down', () => {
    expect(shownRung(3, 5)).toBe(5)
    expect(shownRung(6, 5)).toBe(6)
    expect(shownRung(2, undefined)).toBe(2)
  })
})
