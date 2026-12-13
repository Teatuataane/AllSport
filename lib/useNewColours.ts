'use client'

// ─── The recheck, and the moment it produces ─────────────────────────────────
// HOME runs it. COLOURS (/grades) did too until it became a public guide with
// no personal data (home colours rework, September 2026); keep it one hook so
// any future screen that shows a player's colours asks the server the same way.
//
// The pure half is lib/newColours.ts — same split as activePlayer/useActivePlayer
// and for the same reason: a module that calls localStorage at the wrong moment
// is not testable, and the cold-start rule here is worth testing.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  coloursSeenKey, latestConferredAt, unseenAwards, unseenWithdrawals,
  type AwardLike, type WithdrawalLike,
} from './newColours'
import { recheckGrades } from './recheckGrades'
import { createClient } from './supabase-browser'
import type { GradeState } from './loadGrades'
import { GRADING_RULES_VERSION } from './grading'

/** localStorage throws in a private window and in some embedded views. */
const read = (k: string): string | null => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* nothing to do */ } }

const supabase = createClient()

/** The later of two watermarks, either of which may be missing. */
function laterOf(a: string | null, b: string | null): string | null {
  if (!a) return b
  if (!b) return a
  return Date.parse(b) > Date.parse(a) ? b : a
}

/**
 * Withdrawals newer than the watermark. Its own query, and any failure —
 * PGRST205 before the withdrawals migration, or anything else — is "none":
 * this is a notice, and a missing notice must never cost the page.
 */
async function loadWithdrawals(playerId: string, since: string): Promise<WithdrawalLike[]> {
  const { data, error } = await supabase.from('grade_withdrawals')
    .select('domain_number, rung, grade_name, withdrawn_at, reason')
    .eq('player_id', playerId)
    .gt('withdrawn_at', since)
  return error || !data ? [] : data as WithdrawalLike[]
}

export function useNewColours(
  playerId: string | null,
  state: GradeState | null,
  reload: () => void,
) {
  // What has been seen is this device's watermark (localStorage), read while
  // drawing once per grade state, plus what was dismissed on this page since.
  // The cards are worked out from those, not copied into state by an effect, so
  // they appear in the same frame as the colours they are about.
  const [dismissed, setDismissed] = useState<{ playerId: string; mark: string } | null>(null)
  const [withdrawals, setWithdrawals] = useState<{ playerId: string; rows: WithdrawalLike[] } | null>(null)
  // Once per player per mount. Without this the recheck fires again on every
  // reload it causes, which is a loop.
  const asked = useRef<string | null>(null)

  // Null on the server and in the hydrating render: no grade state yet.
  const stored = useMemo(
    () => (playerId && state ? read(coloursSeenKey(playerId)) : null),
    [playerId, state],
  )
  const mark = laterOf(stored, dismissed && dismissed.playerId === playerId ? dismissed.mark : null)
  const unseen = useMemo<AwardLike[]>(
    () => (state ? unseenAwards(state.awards, mark) : []),
    [state, mark],
  )
  const withdrawn = useMemo<WithdrawalLike[]>(
    () => (withdrawals && withdrawals.playerId === playerId ? unseenWithdrawals(withdrawals.rows, mark) : []),
    [withdrawals, playerId, mark],
  )

  useEffect(() => {
    if (!playerId || !state) return
    const seen = read(coloursSeenKey(playerId))
    if (!seen) {
      // Cold start: mark everything already conferred as seen, so the history
      // replay does not open the app on a stack of cards for old news. Epoch
      // when they hold nothing yet, so their FIRST colour is still news. With
      // no watermark when drawing, nothing showed (unseenAwards of null).
      write(coloursSeenKey(playerId), latestConferredAt(state.allAwards) ?? new Date(0).toISOString())
      return
    }
    let cancelled = false
    void loadWithdrawals(playerId, seen).then(rows => { if (!cancelled) setWithdrawals({ playerId, rows }) })
    return () => { cancelled = true }
  }, [playerId, state])

  useEffect(() => {
    if (!playerId || !state || asked.current === playerId) return
    asked.current = playerId
    // A rules change writes no rows, so the cheap probe would skip this player
    // (GRADING_RULES_VERSION). Force one full run per player per rules version,
    // and only record the version once the server actually answered.
    const rulesKey = `allsport_grading_rules_${playerId}`
    const force = read(rulesKey) !== GRADING_RULES_VERSION
    // Reload only when something landed: the usual answer is nothing, and the
    // colours on screen were already correct before we asked.
    void recheckGrades({ playerId, force }).then(r => {
      if (r.ok && r.writable && r.scored) write(rulesKey, GRADING_RULES_VERSION)
      if (r.conferred.length > 0) reload()
    })
  }, [playerId, state, reload])

  const dismiss = useCallback(() => {
    if (!playerId) return
    // The newest SERVER timestamp among what was shown, not the phone's clock:
    // a clock running ahead would hide a colour conferred just after dismissing.
    const shown = [...unseen.map(a => a.conferred_at), ...withdrawn.map(w => w.withdrawn_at)]
    const latest = shown.reduce<string | null>((m, t) => (!m || Date.parse(t) > Date.parse(m) ? t : m), null)
    // With nothing shown there is nothing to hide; otherwise the new watermark
    // is past everything shown, so both lists empty at once.
    if (!latest) return
    write(coloursSeenKey(playerId), latest)
    setDismissed({ playerId, mark: latest })
  }, [playerId, unseen, withdrawn])

  return { unseen, withdrawn, dismiss }
}
