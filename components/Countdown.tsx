'use client'

// ─── <Countdown> ─────────────────────────────────────────────────────────────
// Draws a live "time left" and is the ONLY thing that redraws each second.
//
// Before Dec 2026 the Kaiārahi panel (JudgeCard, ~1,400 lines) and HOME's vote
// card each held `now` in state and ticked it every second, so the whole panel
// re-rendered once a second for as long as it was open, to change one line of
// text. Same fix as components/play/GameBanner.tsx for the live game clock.
//
// It stops ticking once the time is up, and while the tab is hidden (a phone
// in a pocket does no work); it catches up the moment the tab is shown again.

import { useEffect, useState } from 'react'
import { formatCountdown } from '@/lib/countdown'

export default function Countdown({ until, prefix = '', closed }: {
  /** The moment it runs out, as epoch milliseconds. */
  until: number
  /** Drawn before the time, e.g. "CLOSES IN: ". Not drawn once closed. */
  prefix?: string
  /** What to draw once the time is up. Defaults to formatCountdown's "Closed". */
  closed?: string
}) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined
    const stop = () => { if (timer) { clearInterval(timer); timer = undefined } }
    const tick = () => {
      const t = Date.now()
      setNow(t)
      if (t >= until) stop()
    }
    const start = () => { if (!timer && Date.now() < until) timer = setInterval(tick, 1000) }
    const onVisible = () => {
      if (document.hidden) { stop(); return }
      tick()
      start()
    }
    if (!document.hidden) start()
    document.addEventListener('visibilitychange', onVisible)
    return () => { stop(); document.removeEventListener('visibilitychange', onVisible) }
  }, [until])

  const left = until - now
  if (left <= 0) return <>{closed ?? formatCountdown(0)}</>
  return <>{prefix}{formatCountdown(left)}</>
}
