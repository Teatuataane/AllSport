import { describe, it, expect } from 'vitest'
import {
  climbLadders, ladderExact, winsToNext, winsToReach, starsToLeave, STARS,
  LADDER_FIRST_GAME, LADDER_FIRST_WIN, MAX_WINS_PER_GAME, GATE_COLOURS,
} from '@/lib/winLadder'
import type { MatchRow, PlainGameResult } from '@/lib/matches'
import { TOP_RUNG } from '@/lib/grading'

// Every result a minute apart, in the order written, so the replay order is the test's order.
let t = 0
const at = () => new Date(Date.UTC(2027, 1, 1, 0, 0, 0) + 60_000 * ++t).toISOString()

let n = 0
/** A plain result at an official game: no opponent named. Each in its own game unless `session` is given. */
const plain = (player: string, result: PlainGameResult['result_type'], session = `s${++n}`, event = 'Darts'): PlainGameResult => ({
  id: `r${++n}`, player_id: player, session_id: session, event_name: event, result_type: result, created_at: at(),
})
/** A game both sides recorded: `a` won unless outcome says otherwise. */
const agreed = (a: string, b: string, outcome: MatchRow['outcome'] = 'a', session: string | null = `s${++n}`): MatchRow[] => {
  const created_at = at()
  const m: MatchRow = { id: `m${++n}`, session_id: session, event_name: 'Darts', outcome, created_at, players: [{ player_id: a, side: 'a' }, { player_id: b, side: 'b' }] }
  return [m, {
    ...m, id: `${m.id}r`, outcome: outcome === 'a' ? 'b' : outcome === 'b' ? 'a' : 'draw',
    players: [{ player_id: b, side: 'a' }, { player_id: a, side: 'b' }],
  }]
}
const placeOf = (ladders: ReturnType<typeof climbLadders>, player: string, event = 'Darts') => ladders.get(event)?.get(player)
const wins = (player: string, count: number) => Array.from({ length: count }, () => plain(player, 'win'))
/** Wins that never make a streak: a loss between each. */
const slowWins = (player: string, count: number) => Array.from({ length: count }, () => [plain(player, 'win'), plain(player, 'loss')]).flat()

describe('the ladder Tāne asked for (21 Dec 2026)', () => {
  it('takes about thirty wins from Kahurangi to Taniwha', () => {
    expect(STARS.reduce((a, b) => a + b, 0)).toBe(28)
    expect(starsToLeave(LADDER_FIRST_WIN)).toBe(2)
    expect(starsToLeave(TOP_RUNG)).toBe(0)
  })

  it('puts a first game on Kākāriki and a first win on Kahurangi', () => {
    expect(placeOf(climbLadders([], [plain('p', 'loss')]), 'p')?.rung).toBe(LADDER_FIRST_GAME)
    expect(placeOf(climbLadders([], [plain('p', 'draw')]), 'p')?.rung).toBe(LADDER_FIRST_GAME)
    expect(placeOf(climbLadders([], [plain('p', 'win')]), 'p')?.rung).toBe(LADDER_FIRST_WIN)
  })

  it('counts results logged at an official game with no opponent named', () => {
    // First win: Kahurangi. Two more single wins: Poroporo.
    const p = placeOf(climbLadders([], slowWins('p', 3)), 'p')!
    expect(p.rung).toBe(7)
    expect(p.wins).toBe(3)
  })

  it('never takes a star for a loss or a draw', () => {
    const base = [plain('p', 'win'), plain('p', 'loss'), plain('p', 'win')]
    const before = placeOf(climbLadders([], base), 'p')!
    const after = placeOf(climbLadders([], [...base, plain('p', 'loss'), plain('p', 'draw'), plain('p', 'loss')]), 'p')!
    expect(after.rung).toBe(before.rung)
    expect(after.stars).toBe(before.stars)
  })

  it('pays double from the third win in a row, below Kōura', () => {
    // win (Kahurangi), win (+1), win #3 (+2): Poroporo with one star over.
    const p = placeOf(climbLadders([], wins('p', 3)), 'p')!
    expect(p.rung).toBe(7)
    expect(p.stars).toBe(1)
  })

  it('pays double for beating someone at a higher colour', () => {
    // q climbs to Poroporo, then p (Kahurangi) beats q in a game both record.
    const q = slowWins('q', 3)
    const ms = [...agreed('p', 'x'), ...agreed('x', 'p'), ...agreed('p', 'q')]
    const p = placeOf(climbLadders(ms, q), 'p')!
    expect(p.rung).toBe(7)
  })

  it('counts at most three wins in one event in one game', () => {
    const rs = Array.from({ length: 6 }, () => plain('p', 'win', 'one-game'))
    const p = placeOf(climbLadders([], rs), 'p')!
    expect(p.wins).toBe(MAX_WINS_PER_GAME)
    expect(p.games).toBe(6)
  })

  it('counts at most two wins over the same opponent in a day', () => {
    // Training games against a Kaiārahi: one record each, confirmed by them, no
    // session, so the per-game cap does not apply.
    const ms: MatchRow[] = Array.from({ length: 4 }, (_, i) => ({
      id: `tr${i}`, session_id: null, event_name: 'Darts', outcome: 'a' as const, created_at: at(), confirmed_at: at(),
      players: [{ player_id: 'p', side: 'a' as const }, { player_id: 'k', side: 'b' as const }],
    }))
    expect(placeOf(climbLadders(ms), 'p')!.wins).toBe(2)
  })

  it('ignores a voided game', () => {
    const r = plain('p', 'win', 'voided')
    expect(placeOf(climbLadders([], [r], new Set(['voided'])), 'p')).toBeUndefined()
  })

  it('stops a player with no rated game at Hiriwa, three above Kahurangi', () => {
    const p = placeOf(climbLadders([], slowWins('p', 40)), 'p')!
    expect(p.rung).toBe(LADDER_FIRST_WIN + GATE_COLOURS)
    expect(p.gated).toBe(true)
    expect(winsToNext(p)).toBeGreaterThan(0)
  })

  it('climbs past the gate once the rating rises', () => {
    // Beating a stream of new players lifts the hidden rating as well.
    const ms = Array.from({ length: 30 }, (_, i) => agreed('p', `o${i}`)).flat()
    const p = placeOf(climbLadders(ms), 'p')!
    expect(p.rung).toBeGreaterThan(LADDER_FIRST_WIN + GATE_COLOURS)
  })

  it('does not count a game only one side named outside an official game', () => {
    const one: MatchRow = { id: 'solo', session_id: null, event_name: 'Darts', outcome: 'a', created_at: at(), players: [{ player_id: 'p', side: 'a' }, { player_id: 'q', side: 'b' }] }
    expect(placeOf(climbLadders([one]), 'p')).toBeUndefined()
  })

  it('counts a game one side named at an official game as their own result', () => {
    const one: MatchRow = { id: 'solo2', session_id: 's-x', event_name: 'Darts', outcome: 'a', created_at: at(), players: [{ player_id: 'p', side: 'a' }, { player_id: 'q', side: 'b' }] }
    const ladders = climbLadders([one])
    expect(placeOf(ladders, 'p')?.rung).toBe(LADDER_FIRST_WIN)
    expect(placeOf(ladders, 'q')).toBeUndefined()
  })

  it('gives an exact score part way through a colour', () => {
    expect(ladderExact({ rung: 8, stars: 1, need: 3, wins: 0, games: 0, gated: false })).toBe(8.33)
    expect(ladderExact({ rung: TOP_RUNG, stars: 0, need: 0, wins: 0, games: 0, gated: false })).toBe(TOP_RUNG)
    expect(ladderExact({ rung: LADDER_FIRST_GAME, stars: 0, need: 0, wins: 0, games: 1, gated: false })).toBe(LADDER_FIRST_GAME)
  })

  it('counts the wins to reach a colour', () => {
    expect(winsToReach(undefined, 6)).toBe(1)
    expect(winsToReach(undefined, TOP_RUNG)).toBe(29)
    expect(winsToReach({ rung: 8, stars: 1, need: 4, wins: 0, games: 0, gated: false }, 10)).toBe(8)
    expect(winsToReach({ rung: 9, stars: 0, need: 5, wins: 0, games: 0, gated: false }, 9)).toBe(0)
  })

  it('keeps each event its own ladder', () => {
    const ladders = climbLadders([], [plain('p', 'win', 'g', 'Darts'), plain('p', 'loss', 'g', 'Golf')])
    expect(placeOf(ladders, 'p', 'Darts')?.rung).toBe(LADDER_FIRST_WIN)
    expect(placeOf(ladders, 'p', 'Golf')?.rung).toBe(LADDER_FIRST_GAME)
  })
})
