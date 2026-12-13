// ─── Whose game the scoring screen is showing ────────────────────────────────
// The live game screen's tabs are `player-<id>` (a player's own events),
// `leaderboard`, and, for whoever runs the game, `judge-mode` (score for
// anyone) and `judge-summary` (check scores). The player being viewed decides
// whose swaps, colour profile, contest card and sport ratings load.
//
// Until v0.77.0.1 the page tested for a tab called `judge`, which no longer
// exists (it became `judge-mode`), so the Kaiārahi's scoring view loaded
// nobody: no swaps or added events for the chosen player, and colour buttons
// that read Mā. Kept here, pure and tested, so a tab rename breaks a test.

export const JUDGE_TAB = 'judge-mode'
export const JUDGE_SUMMARY_TAB = 'judge-summary'
export const PLAYER_TAB_PREFIX = 'player-'

/**
 * The registered player whose game is on screen, or null.
 * `judgeTargetId` is the Kaiārahi's chosen player (null for a guest, who has
 * no id and so no swaps or profile).
 */
export function viewedPlayerId(activeTab: string, judgeTargetId: string | null | undefined): string | null {
  if (activeTab.startsWith(PLAYER_TAB_PREFIX)) return activeTab.slice(PLAYER_TAB_PREFIX.length) || null
  if (activeTab === JUDGE_TAB) return judgeTargetId ?? null
  return null
}
