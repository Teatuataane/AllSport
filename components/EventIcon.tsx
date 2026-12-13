'use client'

import { useEffect, useState } from 'react'

// The palette moved to lib/domainColours.ts so server components can use it too.
// Re-exported here because the client call sites (dashboard, live session,
// DomainIcon) already import from this module.
import { domainColor } from '@/lib/domainColours'
export { DOMAIN_COLORS, domainColor } from '@/lib/domainColours'


// Module-level cache: probe each icon URL once per page load, not once per render.
// Absent = not yet probed, and an unprobed icon is ASSUMED PRESENT — see below.
const iconStatus: Record<string, boolean> = {}

/**
 * Appended to every icon URL. A hash of the icon files, computed by
 * next.config.ts at build time, so it changes exactly when an icon is added,
 * removed or re-exported, and no one has to remember to bump it.
 *
 * next.config.ts caches /event-icons/* for a week, and that header is sent on a
 * 404 too: a phone that asked for an icon before its PNG shipped keeps the 404
 * and shows the emoji for up to a week. That is what happened to the 23 icons
 * of v0.33.1.0 (12 Oct 2026), which a hand-bumped '2' then fixed. A new query
 * string is a new cache entry, so a new hash reaches every phone on its next
 * visit. DomainIcon reads it too. The fallback is for tests, which do not run
 * next.config.ts.
 */
export const ICON_VERSION = process.env.NEXT_PUBLIC_ICON_VERSION || '2'

/**
 * Event pictogram tile. Renders /event-icons/{slug}.png as a CSS mask filled
 * with the domain colour — so any solid silhouette on a transparent background
 * (e.g. a black Canva export) displays correctly on the dark theme and always
 * matches its domain. Falls back to the event's emoji until an icon is added.
 */
export default function EventIcon({
  slug,
  emoji,
  domainNumber,
  size = 46,
  tint,
}: {
  slug: string
  emoji?: string
  domainNumber: number
  size?: number
  /** Overrides the domain colour, where colour on the screen means something else. */
  tint?: string
}) {
  // OPTIMISTIC: `!== false` rather than `=== true`, so an icon that has not been
  // probed yet renders its mask immediately instead of waiting.
  //
  // This used to start false, which meant EVERY icon prerendered as its emoji
  // and swapped to the real pictogram only after hydration plus a network round
  // trip — a guaranteed flash on every page load, worst on /prs where dozens
  // swap at once. The fallback was designed for partial icon coverage; coverage
  // was 120/120 from August 2026, so the pessimistic default cost every icon on
  // every page to guard a case that had stopped occurring.
  //
  // The probe stays, because "stopped occurring" is not "cannot occur" — a new
  // event ships before its PNG does. It did in Sept 2026: the 128-event roster
  // shipped ten events without icons, which is exactly this path. It just demotes to what it should always
  // have been: an error path, not a gate. Worst case for a genuinely missing
  // icon is an empty tile for one round trip before the emoji appears.
  //
  // Starting true also matches what the server prerenders, so there is no
  // hydration mismatch.
  // The probe's answer is kept with the slug it was for, so a tile that changes
  // slug never shows the old icon's answer, and a known answer is read straight
  // from the shared cache instead of being copied into state by the effect.
  const [probe, setProbe] = useState<{ slug: string; ok: boolean } | null>(null)
  const known = iconStatus[slug]
  const hasIcon = known !== undefined ? known : probe?.slug === slug ? probe.ok : true

  useEffect(() => {
    if (iconStatus[slug] !== undefined) return
    const img = new Image()
    img.onload = () => { iconStatus[slug] = true; setProbe({ slug, ok: true }) }
    img.onerror = () => { iconStatus[slug] = false; setProbe({ slug, ok: false }) }
    img.src = `/event-icons/${slug}.png?v=${ICON_VERSION}`
  }, [slug])

  const c = tint ?? domainColor(domainNumber)
  const maskUrl = `url(/event-icons/${slug}.png?v=${ICON_VERSION})`

  return (
    <div style={{
      width: size, height: size, flexShrink: 0, borderRadius: Math.round(size * 0.26),
      background: c + '1e', border: `1px solid ${c}55`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      {hasIcon ? (
        <div style={{
          width: '68%', height: '68%', background: c,
          WebkitMaskImage: maskUrl, maskImage: maskUrl,
          WebkitMaskSize: 'contain', maskSize: 'contain',
          WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center', maskPosition: 'center',
        }} />
      ) : (
        <span style={{ fontSize: size * 0.48, lineHeight: 1 }}>{emoji || '•'}</span>
      )}
    </div>
  )
}
