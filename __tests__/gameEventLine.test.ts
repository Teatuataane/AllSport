// ── The rating line on a win/draw/loss button ───────────────────────────────
import { describe, it, expect } from 'vitest'
import { gameEventLine, gameEventLineText, isGameEvent } from '@/lib/gameEventLine'
import { liveEventRung } from '@/lib/scoreColour'
import { getEventBySlug } from '@/lib/eventData'
import { starsToLeave, type LadderPlace } from '@/lib/winLadder'
import type { SportRating } from '@/lib/headToHead'

const tennis = getEventBySlug('tennis')!
const player = { division: "Men's", ageYears: 30, gender: null }
const ratings = (r: SportRating) => new Map([[tennis.name, r]])

const place = (rung: number, stars = 0, extra: Partial<LadderPlace> = {}): SportRating =>
  ({ rating: 1000, games: 0, ladder: { rung, stars, need: starsToLeave(rung), wins: 0, games: 1, gated: false, ...extra } })

describe('gameEventLine: the win ladder (v0.80.0.0)', () => {
  it('asks for a first win before anything is played, and after a first loss', () => {
    expect(gameEventLine(tennis, new Map())).toEqual({ wins: 1, next: 6 })
    expect(gameEventLine(tennis, ratings(place(5)))).toEqual({ wins: 1, next: 6 })
  })

  it('counts the wins to the next colour', () => {
    expect(gameEventLine(tennis, ratings(place(6)))).toEqual({ wins: 2, next: 7 })
    expect(gameEventLine(tennis, ratings(place(8, 1)))).toEqual({ wins: 3, next: 9 })
  })

  it('says Taniwha at the top, and when the hidden rating holds the ladder', () => {
    expect(gameEventLine(tennis, ratings(place(12)))).toEqual({ top: true })
    expect(gameEventLine(tennis, ratings(place(9, 0, { gated: true })))).toEqual({ held: true })
  })

  it('names the first colour above one a drill already gave', () => {
    // Kahurangi from a drill, no win yet: a first win (Kahurangi) and two more.
    expect(gameEventLine(tennis, new Map(), 6)).toEqual({ wins: 3, next: 7 })
    expect(gameEventLine(tennis, ratings(place(6)), 6)).toEqual({ wins: 2, next: 7 })
    expect(gameEventLine(tennis, ratings(place(7, 1)), 6)).toEqual({ wins: 2, next: 8 })
  })

  it('never shows the rating as a number', () => {
    expect(gameEventLine(tennis, ratings({ rating: 1148, games: 10 }))).toEqual({ wins: 1, next: 6 })
  })

  it('says nothing for a drill event, or when the ratings could not be loaded', () => {
    expect(isGameEvent(getEventBySlug('deadlift'))).toBe(false)
    expect(gameEventLine(getEventBySlug('deadlift'), new Map())).toBeNull()
    expect(gameEventLine(tennis, null)).toBeNull()
  })

  it('treats a rating-only event as a game event', () => {
    expect(isGameEvent(getEventBySlug('wrestling'))).toBe(true)
  })

  it('words it', () => {
    expect(gameEventLineText({ wins: 1, next: 6 })).toBe('1 win to Kahurangi')
    expect(gameEventLineText({ wins: 3, next: 9 })).toBe('3 wins to Hiriwa')
    expect(gameEventLineText({ top: true })).toBe('Taniwha')
    expect(gameEventLineText({ held: true })).toBe('Beat a named opponent to climb')
  })
})

describe('the live button colour', () => {
  it('pays win Kahurangi, draw Kākāriki, loss Kōwhai', () => {
    const tiers = tennis.difficultyTiers!
    const game = tiers.findIndex(t => t.scoring === 'sport')
    const r = (term: number) => [{ raw_score: game * 10000 + term, weight_kg: null, difficulty_tier: tiers[game].name }]
    expect(liveEventRung(tennis, r(2), player, null)).toBe(6)
    expect(liveEventRung(tennis, r(1), player, null)).toBe(5)
    expect(liveEventRung(tennis, r(0), player, null)).toBe(4)
  })

  it('takes the rating colour when it is higher than the result', () => {
    const tiers = tennis.difficultyTiers!
    const game = tiers.findIndex(t => t.scoring === 'sport')
    const loss = [{ raw_score: game * 10000, weight_kg: null, difficulty_tier: tiers[game].name }]
    expect(liveEventRung(tennis, loss, player, null, { rating: 1250, games: 10 })).toBe(8.5)
    expect(liveEventRung(tennis, loss, player, null, { rating: 1250, games: 1 })).toBe(8.5)
    expect(liveEventRung(tennis, loss, player, null, { rating: 1250, games: 0 })).toBe(4)
  })

  it('takes the win ladder colour over the rating when there is one', () => {
    const tiers = tennis.difficultyTiers!
    const game = tiers.findIndex(t => t.scoring === 'sport')
    const loss = [{ raw_score: game * 10000, weight_kg: null, difficulty_tier: tiers[game].name }]
    // Parahi with one star of four: 8.25, whatever the rating says.
    expect(liveEventRung(tennis, loss, player, null, { ...place(8, 1), rating: 1250, games: 10 })).toBe(8.25)
  })
})
