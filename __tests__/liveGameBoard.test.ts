import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  botsFor, colourBotTotal, eventPlaces, inPool, ordinal, placesOf, rankEntries, withBots, withMine,
  type LiveEntry,
} from '@/lib/liveGameBoard'

const e = (playerId: string, total: number, division: string | null = "Men's"): LiveEntry =>
  ({ playerId, name: playerId.toUpperCase(), division, total })

describe('places on the live board', () => {
  const field = [e('a', 60), e('b', 72.5, "Women's"), e('c', 60), e('d', 41, 'Juniors')]

  it('ranks on colour total, ties sharing a place', () => {
    expect(rankEntries(field).map(r => [r.playerId, r.place])).toEqual([['b', 1], ['a', 2], ['c', 2], ['d', 4]])
  })

  it('gives a place overall and in the division', () => {
    expect(placesOf(field, 'c')).toEqual({ overall: { place: 2, of: 4 }, division: { place: 1, of: 2, pool: 'men' } })
    expect(placesOf(field, 'zz')).toEqual({ overall: null, division: null })
  })

  it('lays the viewer’s own total over the board', () => {
    const mine = withMine(field, { playerId: 'd', name: 'D', division: 'Juniors' }, 80)
    expect(placesOf(mine, 'd').overall).toEqual({ place: 1, of: 4 })
    expect(withMine(field, null, 80)).toHaveLength(4)
    expect(withMine(field, { playerId: 'n', name: 'N', division: null }, 5)).toHaveLength(5)
  })

  it('filters by division chip', () => {
    expect(inPool(field, 'women').map(x => x.playerId)).toEqual(['b'])
    expect(inPool(field, null)).toHaveLength(4)
  })

  it('writes ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '101st'])
  })
})

describe('bots', () => {
  it('are the overall colour, one up, and the best game', () => {
    const bots = botsFor(6, 63.4)
    expect(bots.map(b => [b.key, b.total, b.rung])).toEqual([['hold', 60, 6], ['next', 70, 7], ['best', 63.4, 6]])
    expect(bots[0].label).toMatch(/ bot$/)
  })

  it('has no hold bot at Mā and none above the top', () => {
    expect(botsFor(0, null).map(b => b.key)).toEqual(['next'])
    expect(botsFor(12, null).map(b => b.key)).toEqual(['hold'])
    expect(colourBotTotal(12)).toBe(120)
  })

  it('drops a bot with the same total as one before it', () => {
    expect(botsFor(6, 60).map(b => b.key)).toEqual(['hold', 'next'])
  })

  it('sit among players without taking a place, a tie going to the person', () => {
    const ranked = rankEntries([e('a', 75), e('b', 60), e('c', 50)])
    const rows = withBots(ranked, botsFor(6, 63.4))
    expect(rows.map(r => r.kind === 'bot' ? `bot:${r.total}:${r.wouldPlace}` : `${r.playerId}:${r.place}`))
      .toEqual(['a:1', 'bot:70:2', 'bot:63.4:2', 'b:2', 'bot:60:2', 'c:3'])
  })

  it('go first when nobody is ahead, and last when everyone is', () => {
    expect(withBots(rankEntries([e('a', 10)]), botsFor(3, null)).map(r => r.kind)).toEqual(['bot', 'bot', 'player'])
    expect(withBots(rankEntries([e('a', 99)]), botsFor(3, null)).map(r => r.kind)).toEqual(['player', 'bot', 'bot'])
  })
})

describe('one event’s places', () => {
  const rows = [
    { player_id: 'a', player_name: 'A', raw_score: 100, score_label: '100kg' },
    { player_id: 'a', player_name: 'A', raw_score: 120, score_label: '120kg' },
    { player_id: 'b', player_name: 'B', raw_score: 120, score_label: '120kg' },
    { player_id: 'c', player_name: 'C', raw_score: 90, score_label: '90kg' },
    { player_id: null, player_name: 'Guest', raw_score: 200, score_label: '200kg' },
  ]
  const div = (id: string) => (id === 'c' ? "Women's" : "Men's")

  it('takes each player’s best, ranks raw scores, and leaves guests out', () => {
    expect(eventPlaces(rows, div, null).map(r => [r.playerId, r.place, r.label])).toEqual([['a', 1, '120kg'], ['b', 1, '120kg'], ['c', 3, '90kg']])
  })

  it('ranks within the division chip', () => {
    expect(eventPlaces(rows, div, 'women').map(r => [r.playerId, r.place])).toEqual([['c', 1]])
  })
})

describe('the board route', () => {
  const src = readFileSync('app/api/games/[sessionId]/board/route.ts', 'utf8')

  it('needs a verified sign-in', () => {
    expect(src).toMatch(/auth\.getUser\(\)/)
    expect(src).not.toMatch(/auth\.getSession\(/)
  })

  it('reads only gender and bodyweights with the service key', () => {
    const elevated = [...src.matchAll(/admin\.from\('([a-z_]+)'\)\.select\('([^']+)'\)/g)].map(m => [m[1], m[2]])
    expect(elevated).toEqual([['players', 'id, gender'], ['player_bodyweights', 'player_id, kg, measured_on']])
    expect(src).not.toMatch(/admin\.(rpc|from\([^)]*\)\.(insert|update|upsert|delete))/)
  })

  it('answers with name, division and total only', () => {
    const shapes = [...src.matchAll(/\{ playerId: [^}]+\}/g)].map(m => m[0])
    expect(shapes.length).toBeGreaterThan(0)
    for (const s of shapes) {
      expect(s).not.toMatch(/kg|gender|bodyweight|bw/i)
    }
    expect(src).not.toMatch(/json\([^)]*(bwOf|genderOf)/)
  })
})
