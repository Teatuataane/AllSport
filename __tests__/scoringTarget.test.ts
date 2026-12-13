import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { viewedPlayerId, JUDGE_TAB, JUDGE_SUMMARY_TAB } from '@/lib/scoringTarget'

describe('viewedPlayerId', () => {
  it("is the player on a player's tab", () => {
    expect(viewedPlayerId('player-abc', 'zzz')).toBe('abc')
  })
  it("is the Kaiārahi's chosen player on Score for anyone", () => {
    expect(viewedPlayerId(JUDGE_TAB, 'abc')).toBe('abc')
  })
  it('is nobody for a guest, the summary or the leaderboard', () => {
    expect(viewedPlayerId(JUDGE_TAB, null)).toBeNull()
    expect(viewedPlayerId(JUDGE_TAB, undefined)).toBeNull()
    expect(viewedPlayerId(JUDGE_SUMMARY_TAB, 'abc')).toBeNull()
    expect(viewedPlayerId('leaderboard', 'abc')).toBeNull()
  })
})

describe('the scoring screen', () => {
  const page = readFileSync('app/scoring/[sessionId]/page.tsx', 'utf8')
  it('uses the tab names this rule knows', () => {
    // The bug: a check for a tab called 'judge', which the screen never sets.
    expect(page).not.toMatch(/activeTab === 'judge'(?!-)/)
    expect(page).toContain(`'${JUDGE_TAB}'`)
    expect(page).toContain(`'${JUDGE_SUMMARY_TAB}'`)
    expect(page).toContain('viewedPlayerId(activeTab, judgeTarget?.id)')
  })
})
