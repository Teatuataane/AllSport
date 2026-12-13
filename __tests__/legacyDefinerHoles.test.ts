// ── Legacy definer holes (janitor audit, 13 Dec 2026) ─────────────────────────
// What this pins:
//   1. The points-era definer RPCs are not executable by a client. Before this,
//      a signed-out visitor could call award_session_points(uuid) on a live game
//      and stop its placements being computed at close.
//   2. referrals has no open write policy: a player may only name their own
//      referrer, unqualified; nobody updates a referral from the browser.
//   3. Every definer function the audit found unpinned gets a search_path.
//   4. The only referral write the app makes still fits the new policy.
// A later migration that re-grants any of these must say why, and change this.

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const sql = readFileSync('supabase/migrations/20261212235248_close_legacy_definer_holes.sql', 'utf8')
const flat = sql.replace(/\s+/g, ' ')

describe('legacy points-era RPCs', () => {
  const revoked = [
    'award_session_points(uuid)',
    'award_colour_rungs(uuid, uuid)',
    'recompute_player_total(uuid)',
    'refresh_rankings_rank(integer)',
    'calculate_streak(uuid)',
    'get_player_season_pr(uuid, text, integer)',
    'get_player_top_event(uuid, text)',
  ]
  it.each(revoked)('%s is revoked from PUBLIC, anon and authenticated', fn => {
    expect(flat).toContain(`REVOKE EXECUTE ON FUNCTION public.${fn} FROM PUBLIC, anon, authenticated;`)
  })

  it('the app never calls them', () => {
    const callers = ['app/my-koha/page.tsx', 'app/vote/[voteId]/results/page.tsx', 'app/components/JudgeCard.tsx']
      .map(f => readFileSync(f, 'utf8')).join('\n')
    for (const fn of revoked) expect(callers).not.toContain(`'${fn.split('(')[0]}'`)
  })
})

describe('referrals', () => {
  it('drops the open insert and update policies', () => {
    expect(flat).toContain('DROP POLICY IF EXISTS referrals_insert ON public.referrals;')
    expect(flat).toContain('DROP POLICY IF EXISTS referrals_update ON public.referrals;')
    expect(flat).not.toMatch(/CREATE POLICY \w+ ON public\.referrals FOR UPDATE/)
  })

  it('lets a player name only their own referrer, never themselves, unqualified', () => {
    expect(flat).toMatch(/CREATE POLICY referrals_insert_self ON public\.referrals FOR INSERT TO authenticated/)
    expect(flat).toContain('referred_id = auth.uid()')
    expect(flat).toContain('referrer_id <> auth.uid()')
    expect(flat).toContain('session_count = 0')
    expect(flat).toContain('qualified_at IS NULL')
    expect(flat).toContain('REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.referrals FROM anon;')
  })

  it("the app's one referral write fits that policy", () => {
    const koha = readFileSync('app/my-koha/page.tsx', 'utf8')
    expect(koha).toContain(".insert({ referrer_id: selectedCandidate.id, referred_id: userId })")
    expect(koha).not.toMatch(/from\('referrals'\)\s*\.(update|upsert|delete)/)
  })
})

describe('search_path', () => {
  it.each([
    'award_session_points()', 'award_session_points(uuid)', 'calculate_streak(uuid)',
    'get_player_season_pr(uuid, text, integer)', 'get_referrer_by_code(text)',
    'increment_referral_session_count()', 'refresh_rankings_rank(integer)',
    'set_player_referral_code()', 'update_average_placement()',
  ])('%s is pinned', fn => {
    expect(flat).toContain(`ALTER FUNCTION public.${fn} SET search_path = public;`)
  })

  it('ends with an assertion over every definer function', () => {
    expect(flat).toContain('still has no pinned search_path')
  })
})
