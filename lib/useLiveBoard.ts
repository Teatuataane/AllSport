'use client'

// ─── The live board, read from the server ────────────────────────────────────
// Everyone's colour total in this game (app/api/games/[sessionId]/board). Read
// again whenever the game's scores change, which the scoring screen already
// hears through lib/liveSession.ts, so this adds no polling of its own. A score
// is asked for twice, a moment after it lands and again a few seconds later,
// because the server keeps one answer per game for five seconds.
//
// Null until the first answer, or when the route refuses (no service key, not
// signed in): the screen then shows no places, as before v0.77.0.0.

import { useEffect, useState } from 'react'
import type { LiveEntry } from './liveGameBoard'

export type LiveBoard = { closed: boolean; official: boolean; entries: LiveEntry[] }

export function useLiveBoard(sessionId: string | null, scoresKey: string): LiveBoard | null {
  const [board, setBoard] = useState<{ sessionId: string; board: LiveBoard } | null>(null)

  useEffect(() => {
    if (!sessionId) return
    let cancelled = false
    const read = () => {
      fetch(`/api/games/${sessionId}/board`, { cache: 'no-store' })
        .then(r => (r.ok ? r.json() as Promise<LiveBoard> : null))
        .then(b => { if (!cancelled && b && Array.isArray(b.entries)) setBoard({ sessionId, board: b }) })
        .catch(() => { /* keep the last board */ })
    }
    const soon = setTimeout(read, 1_500)
    const again = setTimeout(read, 7_000)
    return () => { cancelled = true; clearTimeout(soon); clearTimeout(again) }
  }, [sessionId, scoresKey])

  return board && board.sessionId === sessionId ? board.board : null
}
