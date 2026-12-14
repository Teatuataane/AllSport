// ─── The live game's banner ──────────────────────────────────────────────────
// The game at a glance (Tāne, 14 Dec 2026). COLOURS: the game colour, then the
// best and worst event so far, each with its colour (names, never numbers).
// PLACEMENT: overall, then the division, one line each. Then the bodyweight of
// the day and time left. The bodyweight moved up here from the top of the
// event list so the events are the page.
//
// Its own component because the clock ticks every second (v0.48.0.0). While
// the tick lived in the scoring page, the whole page, open sheet and all,
// redrew every second; now only this banner does. The page hears from it once,
// when the clock reaches zero.

'use client'

import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ordinal, type EventColour, type Place, type Pool } from '@/lib/liveGameBoard'
import { gradeForRung } from '@/lib/grading'
import { ColourCircle } from '@/components/GradesCard'

const POOL_NAME: Record<Pool, string> = { men: "Men's", women: "Women's", juniors: 'Juniors' }

const GAME_MINUTES = 100

function fmtCountdown(secs: number): string {
  const m = Math.floor(secs / 60)
  const s = secs % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

type Clock = { kind: 'none' } | { kind: 'before'; secs: number } | { kind: 'live'; secs: number }

function clockAt(startedAt: string | null, now: number): Clock {
  if (!startedAt) return { kind: 'none' }
  const start = new Date(startedAt).getTime()
  if (now < start) return { kind: 'before', secs: Math.ceil((start - now) / 1000) }
  return { kind: 'live', secs: Math.max(0, Math.floor((start + GAME_MINUTES * 60 * 1000 - now) / 1000)) }
}

export type BannerBodyweight = {
  /** The declaration in force today, or null. */
  kg: number | null
  /** Today's events grade on bodyweight, so a missing one matters. */
  needed: boolean
  /** The editor under the banner is open. */
  open: boolean
  onToggle: () => void
}

/** A game colour as the banner draws it: a circle and the name, never a number. */
function GameColour({ rung, size }: { rung: number; size: number }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: size >= 28 ? 8 : 6 }}>
      {/* A light rim, or Kahurangi's blue vanishes into the banner's. */}
      <span style={{ display: 'inline-flex', borderRadius: '50%', boxShadow: '0 0 0 1.5px rgba(255,255,255,0.85)' }}>
        <ColourCircle rung={rung} size={Math.round(size * 0.6)} />
      </span>
      {gradeForRung(rung).name.toUpperCase()}
    </span>
  )
}

export default function GameBanner({ startedAt, isActive, ended, colourRung, bestEvent = null, worstEvent = null, flash, places, bodyweight, runGame, children, onExpired }: {
  /** sessions.started_at; null until the session has loaded. */
  startedAt: string | null
  /** sessions.is_active as loaded. A game already closed never fires onExpired. */
  isActive: boolean
  /** The page's own "this game is over". */
  ended: boolean
  /**
   * This player's game colour so far (gameColourRung of the colour total), or
   * null. Shown as a colour name only, no number (Tāne, 14 Dec 2026).
   */
  colourRung: number | null
  /** The best event so far and its colour (lib/liveGameBoard.ts bestAndWorst). */
  bestEvent?: EventColour | null
  /** The worst event so far; null with fewer than two played. */
  worstEvent?: EventColour | null
  /** The game colour's rise, while it animates. */
  flash: { from: number; to: number } | null
  /** Place in the whole game and in the division, from lib/liveGameBoard.ts. */
  places: { overall: Place | null; division: (Place & { pool: Pool }) | null }
  /** Null for a guest or a game with no player tab open. */
  bodyweight: BannerBodyweight | null
  /** Only for whoever runs the game: opens the scoring and checking tools. */
  runGame?: { active: boolean; onToggle: () => void }
  /** Drawn inside the sticky bar, under the figures (the bodyweight editor). */
  children?: ReactNode
  /** Called once, when the clock reaches zero on a game still open. */
  onExpired: () => void
}) {
  const [now, setNow] = useState(() => Date.now())
  // The latest callback, read when the clock runs out, so a new function from
  // each page render does not restart the interval.
  const expired = useRef(onExpired)
  useEffect(() => { expired.current = onExpired }, [onExpired])

  useEffect(() => {
    if (!startedAt) return
    const end = new Date(startedAt).getTime() + GAME_MINUTES * 60 * 1000
    let fired = false
    const tick = () => {
      const t = Date.now()
      setNow(t)
      if (t >= end && isActive && !fired) { fired = true; expired.current() }
    }
    tick()
    const iv = setInterval(tick, 1000)
    return () => clearInterval(iv)
  }, [startedAt, isActive])

  // The banner sticks under the site bar (--site-bar-h, from Navbar) and the
  // tab bar sticks under the banner, so the tabs need the banner's real height.
  // Published as a CSS variable on the page root, not as page state, so a
  // resize (or the bodyweight editor opening) never redraws the page.
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = bar.current
    if (!el) return
    const root = document.documentElement
    const publish = () => root.style.setProperty('--game-banner-h', `${el.offsetHeight}px`)
    publish()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(publish)
    ro?.observe(el)
    return () => { ro?.disconnect(); root.style.removeProperty('--game-banner-h') }
  }, [])

  const clock = clockAt(startedAt, now)
  const timerColour = clock.kind === 'before' ? 'var(--purple)'
    : clock.kind === 'live' ? (clock.secs < 600 ? 'var(--red)' : clock.secs < 1800 ? 'var(--amber)' : 'var(--green)')
    : 'var(--green)'
  const timerDisplay = ended ? 'ENDED' : clock.kind === 'none' ? '--:--' : fmtCountdown(clock.secs)
  const timerLabel = ended ? 'Game' : clock.kind === 'before' ? 'Starts in' : 'Time left'
  const { overall, division } = places

  return (
    <div ref={bar} style={{ position: 'sticky', top: 'var(--site-bar-h, 0px)', zIndex: 10 }}>
      <div style={{ background: 'var(--blue)', padding: '10px 12px 12px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.9fr 0.85fr 0.95fr', gap: '6px', alignItems: 'start' }}>
          <Cell label="Colours" subNode={(bestEvent || worstEvent) ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {bestEvent && <EventLine label="Best" ev={bestEvent} />}
              {worstEvent && <EventLine label="Worst" ev={worstEvent} />}
            </div>
          ) : undefined}>
            {flash ? (
              <span style={{ display: 'inline-block', animation: 'rankImprove 1.4s cubic-bezier(0.16,1,0.3,1)' }}>
                <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: '16px' }}><GameColour rung={flash.from} size={16} /></span>
                <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: '16px', margin: '0 4px' }}>→</span>
                <span style={{ fontSize: '20px' }}><GameColour rung={flash.to} size={22} /></span>
              </span>
            ) : colourRung === null ? '—' : <span style={{ fontSize: '19px' }}><GameColour rung={colourRung} size={20} /></span>}
          </Cell>
          <Cell label="Placement" subNode={division ? (
            // The division on its own line, a size down from overall.
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', lineHeight: 1, color: 'var(--white)', whiteSpace: 'nowrap', letterSpacing: '0.03em' }}>
              {ordinal(division.place)}<span style={{ ...SMALL, fontSize: '12px' }}>/{division.of}</span>
              <div style={{ fontFamily: 'var(--font-label)', fontSize: '12px', color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: '2px' }}>
                {POOL_NAME[division.pool]}
              </div>
            </div>
          ) : undefined}>
            {overall ? <>{ordinal(overall.place)}<span style={SMALL}>/{overall.of}</span></> : '—'}
          </Cell>
          {bodyweight ? (
            <button type="button" className="press" onClick={bodyweight.onToggle} aria-expanded={bodyweight.open}
              aria-label={bodyweight.kg != null ? `Bodyweight ${bodyweight.kg} kilograms, change` : 'Add your bodyweight'}
              style={{ all: 'unset', cursor: 'pointer', minHeight: 44, display: 'block' }}>
              <Cell label="Bodyweight" sub={bodyweight.kg != null ? (bodyweight.open ? 'Close' : 'Change') : undefined}>
                {bodyweight.kg != null
                  ? <>{bodyweight.kg}<span style={SMALL}>kg</span></>
                  : <span style={{
                      fontFamily: 'var(--font-label)', fontSize: '13px', letterSpacing: '0.08em', textTransform: 'uppercase',
                      background: bodyweight.needed ? 'var(--amber)' : 'rgba(255,255,255,0.18)', color: bodyweight.needed ? 'var(--black)' : 'var(--white)',
                      borderRadius: 'var(--radius-pill)', padding: '4px 10px', fontWeight: 600, display: 'inline-block',
                    }}>Add</span>}
              </Cell>
            </button>
          ) : <div />}
          <Cell label={timerLabel} align="right" subNode={runGame && (
            // Only for whoever runs the game, in the line under the clock so the
            // banner is no taller for them than for anyone else.
            <button type="button" className="press" onClick={runGame.onToggle} aria-pressed={runGame.active} style={{
              minHeight: 28, padding: '0 10px', borderRadius: 'var(--radius-pill)', cursor: 'pointer', marginTop: '2px',
              fontFamily: 'var(--font-label)', fontSize: '12px', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase',
              background: runGame.active ? 'var(--white)' : 'transparent', color: runGame.active ? 'var(--blue)' : 'var(--white)',
              border: '1px solid rgba(255,255,255,0.7)', whiteSpace: 'nowrap',
            }}>{runGame.active ? 'Close' : 'Run game'}</button>
          )}>
            <span style={{ color: timerColour, fontVariantNumeric: 'tabular-nums' }}>{timerDisplay}</span>
          </Cell>
        </div>
      </div>
      <div style={{ height: '3px', background: 'linear-gradient(90deg, var(--red), var(--amber), var(--pink), var(--purple), var(--blue), var(--green))' }} />
      {children}
    </div>
  )
}

/** "Best ● Deadlift": an event and its colour, cut short to fit. */
function EventLine({ label, ev }: { label: string; ev: EventColour }) {
  const g = gradeForRung(ev.rung)
  return (
    <div title={`${label}: ${ev.name}, ${g.name}`} style={{
      display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0,
      fontFamily: 'var(--font-label)', fontSize: '12px', lineHeight: 1.2, color: 'var(--white)', letterSpacing: '0.02em',
    }}>
      <span style={{ color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: '0.06em', flexShrink: 0 }}>{label}</span>
      <span style={{ display: 'inline-flex', borderRadius: '50%', boxShadow: '0 0 0 1px rgba(255,255,255,0.85)', flexShrink: 0 }}>
        <ColourCircle rung={ev.rung} size={10} />
      </span>
      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{ev.name}</span>
    </div>
  )
}

const SMALL = { fontSize: '15px', color: 'rgba(255,255,255,0.7)', marginLeft: '1px' }

function Cell({ label, sub, subNode, align = 'left', children }: { label: string; sub?: string; subNode?: ReactNode; align?: 'left' | 'right'; children: ReactNode }) {
  return (
    <div style={{ textAlign: align, minWidth: 0 }}>
      <div style={{
        fontSize: '12px', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: '0.08em',
        marginBottom: '2px', fontFamily: 'var(--font-label)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
      }}>{label}</div>
      <div style={{ fontSize: '28px', fontWeight: 700, fontFamily: 'var(--font-display)', letterSpacing: '0.03em', lineHeight: 1, whiteSpace: 'nowrap', color: 'var(--white)' }}>
        {children}
      </div>
      {subNode ? <div style={{ marginTop: '3px' }}>{subNode}</div> : (
        <div style={{
          fontSize: '12px', color: 'rgba(255,255,255,0.85)', fontFamily: 'var(--font-label)', textTransform: 'uppercase',
          letterSpacing: '0.06em', marginTop: '3px', minHeight: '15px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>{sub ?? ''}</div>
      )}
    </div>
  )
}
