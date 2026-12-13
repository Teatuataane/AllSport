'use client'

// ─── The live game's leaderboard tab (v0.76.0.0) ─────────────────────────────
// Tāne, 14 Dec 2026: like the Season board. Division chips, then the podium
// (1st, 2nd and 3rd on colour score, all divisions first), then the rest of the
// field with the viewer's bots slotted in as goals, then the game's events laid
// out like the scoring screen: tap one to see everyone's place in it.
//
// Presentational: the page passes the ranked totals (lib/useLiveBoard.ts, with
// the viewer's own total laid over), the bots (lib/liveGameBoard.ts) and the
// results. The rules are in lib/liveGameBoard.ts.

import { useMemo, useState } from 'react'
import EventIcon from '@/components/EventIcon'
import { GradeDot } from '@/components/GradeDot'
import { gradeForRung } from '@/lib/grading'
import { gameColourRung } from '@/lib/gameReport'
import { getEventByName } from '@/lib/eventData'
import { standardsLadder } from '@/lib/standardsLadder'
import { NEUTRAL_ICON_TINT } from '@/lib/scoreColour'
import type { GradePlayer } from '@/lib/playerGrades'
import {
  eventPlaces, inPool, ordinal, rankEntries, withBots,
  type Bot, type BoardRow, type LiveEntry, type Pool,
} from '@/lib/liveGameBoard'
import { sportWDL } from './chrome'

type Ev = { id: string; event_name: string; event_slug: string; domain_number: number; domain_name: string; display_order: number }
type Row = { player_id: string | null; player_name: string; event_id: string; raw_score: number; score_label: string }

const CHIPS: { key: Pool | 'all'; label: string; color: string }[] = [
  { key: 'all', label: 'All-Divisions', color: '#F9B051' },
  { key: 'men', label: "Men's", color: '#2371BB' },
  { key: 'women', label: "Women's", color: '#EA4742' },
  { key: 'juniors', label: 'Juniors', color: '#4DB26E' },
]
const SHORT: Record<string, string> = { "Men's": 'Men', "Women's": 'Women', Juniors: 'Junior' }
const MEDAL: Record<number, string> = { 1: '#D9B84A', 2: '#C9D0D9', 3: '#C08A5A' }
const ME = '#F9B051'
const RAINBOW = 'linear-gradient(90deg, var(--red), var(--amber), var(--pink), var(--purple), var(--blue), var(--green))'

export default function GameLeaderboard({
  entries, loaded, closed, events, results, divisionOf, currentPlayerId, bots, viewer,
}: {
  /** Everyone's colour total, the viewer's own laid over. */
  entries: LiveEntry[]
  /** The board has answered at least once. */
  loaded: boolean
  closed: boolean
  events: Ev[]
  results: Row[]
  divisionOf: (playerId: string) => string | null
  currentPlayerId: string | null
  /** The viewer's goals (lib/liveGameBoard.ts botsFor). */
  bots: Bot[]
  /** For a colour bot's target on each event, on the viewer's own list. */
  viewer: { player: GradePlayer | null; bodyweightKg: number | null }
}) {
  const [pool, setPool] = useState<Pool | 'all'>('all')
  const [openEvent, setOpenEvent] = useState<string | null>(null)
  const p = pool === 'all' ? null : pool

  const ranked = useMemo(() => rankEntries(inPool(entries, p)), [entries, p])
  const podium = ranked.filter(r => r.place <= 3).slice(0, 3)
  const rest: BoardRow[] = useMemo(() => {
    const onPodium = new Set(podium.map(r => r.playerId))
    return withBots(ranked, bots).filter(r => r.kind === 'bot' || !onPodium.has(r.playerId))
  }, [ranked, bots, podium])

  const ordered = useMemo(() => [...events].sort((a, b) => a.domain_number - b.domain_number || a.display_order - b.display_order), [events])

  return (
    <div style={{ padding: '14px 16px 32px' }}>
      <div role="group" aria-label="Division" className="no-scrollbar" style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 16 }}>
        {CHIPS.map(c => {
          const on = pool === c.key
          return (
            <button key={c.key} type="button" aria-pressed={on} className="press" onClick={() => setPool(c.key)} style={{
              flexShrink: 0, minHeight: 44, padding: '0 16px', borderRadius: 'var(--radius-pill)', cursor: 'pointer',
              fontFamily: 'var(--font-label)', fontWeight: 700, fontSize: 13, letterSpacing: '0.1em', textTransform: 'uppercase',
              background: on ? c.color : 'transparent', border: `1px solid ${on ? c.color : 'var(--border)'}`, color: on ? '#fff' : 'var(--grey)',
            }}>{c.label}</button>
          )
        })}
      </div>

      {ranked.length === 0 ? (
        <p style={{ color: 'var(--grey)', fontSize: 14, margin: '8px 0 24px' }}>
          {loaded ? 'No scores in this division yet.' : 'Places appear as scores come in.'}
        </p>
      ) : (
        <ol aria-label="Podium" style={{
          listStyle: 'none', margin: '0 0 14px', padding: 0,
          display: 'grid', gridTemplateColumns: `repeat(${Math.max(podium.length, 1)}, minmax(0, 1fr))`, gap: 8, alignItems: 'end',
        }}>
          {podiumOrder(podium).map(r => (
            <PodiumCard key={r.playerId} entry={r} mine={r.playerId === currentPlayerId} showDivision={p == null} />
          ))}
        </ol>
      )}

      {rest.length > 0 && (
        <ol aria-label="The field" style={{ listStyle: 'none', margin: '0 0 24px', padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {rest.map(r => r.kind === 'bot'
            ? <BotRow key={`bot-${r.key}`} bot={r} />
            : <FieldRow key={r.playerId} entry={r} mine={r.playerId === currentPlayerId} showDivision={p == null} />)}
        </ol>
      )}

      {!closed && ranked.length > 0 && (
        <p style={{ color: 'var(--grey)', fontSize: 12.5, margin: '-12px 0 20px', lineHeight: 1.45 }}>
          Live colour scores, scaled for age and sex. A game against someone counts at its win, draw or loss until the game closes.
        </p>
      )}

      <div style={{ fontFamily: 'var(--font-label)', fontSize: 12, color: 'var(--grey)', letterSpacing: '0.14em', textTransform: 'uppercase', margin: '4px 0 10px' }}>
        Events
      </div>
      {ordered.map(ev => {
        const evData = getEventByName(ev.event_name)
        const rows = results.filter(r => r.event_id === ev.id)
        const places = eventPlaces(rows, divisionOf, p)
        const leader = places[0]
        const open = openEvent === ev.id
        const sport = evData?.inputMode === 'sport'
        const scoreOf = (playerId: string, label: string) =>
          sport ? sportWDL(rows.filter(r => r.player_id === playerId)) : label
        const targets = evData && viewer.player
          ? bots.filter(b => b.key !== 'best').map(b => ({
              bot: b, label: standardsLadder(evData, viewer.player!, viewer.bodyweightKg).find(l => l.rung === b.rung)?.label ?? null,
            })).filter(t => t.label)
          : []
        return (
          <div key={ev.id} style={{ marginBottom: 8 }}>
            <button type="button" className="press" aria-expanded={open} onClick={() => setOpenEvent(open ? null : ev.id)} style={{
              width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px',
              borderRadius: open ? 'var(--radius-lg) var(--radius-lg) 0 0' : 'var(--radius-lg)', cursor: 'pointer',
              background: 'var(--surface)', border: `1px solid ${open ? 'var(--blue)' : 'var(--border)'}`, color: 'var(--white)', fontFamily: 'var(--font-body)',
            }}>
              <EventIcon slug={ev.event_slug || evData?.slug || ''} emoji={evData?.emoji} domainNumber={ev.domain_number} size={40} tint={NEUTRAL_ICON_TINT} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, letterSpacing: '0.03em', lineHeight: 1 }}>{ev.event_name}</div>
                <div style={{ fontFamily: 'var(--font-label)', fontSize: 12, color: 'var(--grey)', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: 4 }}>
                  {ev.domain_number} · {ev.domain_name}
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 1, minWidth: 0, maxWidth: '45%' }}>
                {leader ? (
                  <>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 17, color: 'var(--white)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {scoreOf(leader.playerId, leader.label)}
                    </div>
                    <div style={{ fontFamily: 'var(--font-label)', fontSize: 12, color: MEDAL[1], textTransform: 'uppercase', letterSpacing: '0.06em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {leader.name}
                    </div>
                  </>
                ) : (
                  <span style={{ fontFamily: 'var(--font-label)', fontSize: 12, color: 'var(--grey)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>No scores</span>
                )}
              </div>
              <Chevron open={open} />
            </button>
            {open && (
              <div style={{ background: 'var(--dark)', border: '1px solid var(--blue)', borderTop: 'none', borderRadius: '0 0 var(--radius-lg) var(--radius-lg)', padding: '8px 10px 10px' }}>
                {places.length === 0 && <div style={{ color: 'var(--grey)', fontSize: 13, padding: '6px 4px' }}>No scores yet.</div>}
                {places.map(e => {
                  const mine = e.playerId === currentPlayerId
                  return (
                    <div key={e.playerId} style={{
                      display: 'flex', alignItems: 'center', gap: 10, padding: '8px 6px',
                      borderRadius: 'var(--radius-md)', background: mine ? 'rgba(249,176,81,0.08)' : undefined,
                    }}>
                      <PlaceDot place={e.place} />
                      <div style={{ flex: 1, minWidth: 0, fontSize: 14, color: mine ? ME : 'var(--grey-light)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {e.name}
                        {p == null && e.division && <span style={{ fontFamily: 'var(--font-label)', fontSize: 12, color: 'var(--grey)', marginLeft: 6 }}>{SHORT[e.division] ?? e.division}</span>}
                      </div>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: 'var(--white)', flexShrink: 0 }}>{scoreOf(e.playerId, e.label)}</div>
                    </div>
                  )
                })}
                {targets.length > 0 && (
                  <div style={{ borderTop: '1px dashed var(--border-strong)', marginTop: 6, paddingTop: 6 }}>
                    {targets.map(t => (
                      <div key={t.bot.key} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 6px', color: 'var(--grey)' }}>
                        <BotMark rung={t.bot.rung} />
                        <div style={{ flex: 1, minWidth: 0, fontSize: 13.5 }}>{t.bot.label}</div>
                        <div style={{ fontFamily: 'var(--font-label)', fontSize: 13, color: 'var(--grey-light)', textAlign: 'right' }}>{t.label}</div>
                      </div>
                    ))}
                    <div style={{ fontSize: 12, color: 'var(--grey)', padding: '2px 6px 0' }}>Your own targets, on your list.</div>
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

/** 2nd, 1st, 3rd: the winner in the middle, as a podium stands. */
function podiumOrder<T extends { place: number }>(top: readonly T[]): T[] {
  if (top.length < 3) return [...top]
  return [top[1], top[0], top[2]]
}

function ColourOf({ total }: { total: number }) {
  const g = gradeForRung(gameColourRung(total))
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-label)', fontSize: 13, color: 'var(--grey-light)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
      <GradeDot grade={g} size={12} />{g.name}
    </span>
  )
}

function PodiumCard({ entry, mine, showDivision }: { entry: LiveEntry & { place: number }; mine: boolean; showDivision: boolean }) {
  const medal = MEDAL[entry.place]
  const tall = entry.place === 1
  return (
    <li style={{
      position: 'relative', overflow: 'hidden', borderRadius: 'var(--radius-lg)', background: mine ? '#14100a' : 'var(--surface)',
      border: `1px solid ${mine ? ME : medal ? `${medal}55` : 'var(--border)'}`,
      padding: tall ? '18px 10px 14px' : '14px 10px 12px', textAlign: 'center', minWidth: 0,
    }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: entry.place === 1 ? RAINBOW : medal ?? 'var(--border)' }} />
      <div style={{ fontFamily: 'var(--font-display)', fontSize: tall ? 44 : 36, lineHeight: 1, color: medal ?? 'var(--grey)' }}>{entry.place}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, letterSpacing: '0.02em', marginTop: 6, lineHeight: 1.05, color: 'var(--white)', overflowWrap: 'anywhere' }}>
        {entry.name}
      </div>
      <div style={{ marginTop: 8 }}><ColourOf total={entry.total} /></div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--white)', marginTop: 4 }}>{entry.total}</div>
      {showDivision && entry.division && (
        <div style={{ fontFamily: 'var(--font-label)', fontSize: 12, color: 'var(--grey)', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: 2 }}>
          {SHORT[entry.division] ?? entry.division}
        </div>
      )}
      {mine && <div style={{ fontFamily: 'var(--font-label)', fontSize: 12, color: ME, letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: 4 }}>You</div>}
    </li>
  )
}

function FieldRow({ entry, mine, showDivision }: { entry: LiveEntry & { place: number }; mine: boolean; showDivision: boolean }) {
  return (
    <li style={{
      display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 'var(--radius-md)',
      background: mine ? '#14100a' : 'var(--surface)', border: `1px solid ${mine ? ME : 'var(--border)'}`,
    }}>
      <PlaceDot place={entry.place} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, color: mine ? ME : 'var(--white)', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {entry.name}
          {showDivision && entry.division && <span style={{ fontFamily: 'var(--font-label)', fontSize: 12, color: 'var(--grey)', marginLeft: 6, fontWeight: 400 }}>{SHORT[entry.division] ?? entry.division}</span>}
        </div>
        <ColourOf total={entry.total} />
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--white)' }}>{entry.total}</div>
    </li>
  )
}

function BotRow({ bot }: { bot: Bot & { wouldPlace: number } }) {
  return (
    <li aria-label={`${bot.label}, ${bot.total}, would be ${ordinal(bot.wouldPlace)}`} style={{
      display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 'var(--radius-md)',
      border: '1px dashed var(--border-strong)', color: 'var(--grey)',
    }}>
      <BotMark rung={bot.rung} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, color: 'var(--grey-light)' }}>{bot.label}</div>
        <div style={{ fontFamily: 'var(--font-label)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          Beat it · would be {ordinal(bot.wouldPlace)}
        </div>
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--grey-light)' }}>{bot.total}</div>
    </li>
  )
}

/** A bot's marker: its colour in a dashed ring, never a place number. */
function BotMark({ rung }: { rung: number }) {
  return (
    <span aria-hidden style={{
      width: 26, height: 26, borderRadius: '50%', flexShrink: 0, border: '1px dashed var(--border-strong)',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <GradeDot grade={gradeForRung(rung)} size={12} />
    </span>
  )
}

function PlaceDot({ place }: { place: number }) {
  const medal = MEDAL[place]
  return (
    <span style={{
      width: 26, height: 26, borderRadius: '50%', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 12, fontWeight: 700, background: medal ?? 'var(--border-strong)', color: medal ? 'var(--black)' : 'var(--grey-light)',
    }}>{place}</span>
  )
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" style={{
      flexShrink: 0, color: open ? 'var(--blue)' : 'var(--grey)',
      transform: open ? 'rotate(180deg)' : 'none', transition: 'transform var(--dur) var(--ease)',
    }}>
      <path d="M3 5.5 7 9.5 11 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
