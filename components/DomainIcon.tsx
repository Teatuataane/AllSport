'use client'

import { useEffect, useState } from 'react'
import { domainColor, ICON_VERSION } from './EventIcon'

// Domain name → icon slug. Keep in sync with DOMAIN_ORDER in lib/eventData.ts.
// Files live in public/domain-icons/{slug}.png (transparent silhouette, tinted here).
const DOMAIN_SLUGS: Record<string, string> = {
  'Maximal Strength': 'maximal-strength',
  'Calisthenics': 'calisthenics',
  'Power': 'power',
  'Speed': 'speed',
  'Stamina': 'stamina',
  // Domain 5's name until Sept 2026. event_vote_nominations keep it, and so do
  // session_events rows until migration 20260930011149 rewrites them.
  'Anaerobic Endurance': 'stamina',
  // Renamed from Aerobic Endurance 5 Oct 2026; the icon file keeps its name.
  // The old name stays mapped for vote nominations that still carry it.
  'Endurance': 'aerobic-endurance',
  'Aerobic Endurance': 'aerobic-endurance',
  'Flexibility': 'flexibility',
  'Control': 'body-awareness',
  'Coordination': 'coordination',
  'Aim': 'aim-and-precision',
}

export function domainSlug(domainName: string): string {
  return DOMAIN_SLUGS[domainName]
    || domainName.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

// Module-level cache: probe each icon URL once per page load, not once per render.
// Absent = not yet probed, and an unprobed icon is ASSUMED PRESENT — see EventIcon.
const iconStatus: Record<string, boolean> = {}

/**
 * Domain pictogram tile — mirrors EventIcon. Renders
 * /domain-icons/{slug}.png as a CSS mask filled with the domain colour, so a
 * flat black Canva silhouette on a transparent background displays correctly on
 * the dark theme and always matches its domain. Falls back to the domain number
 * in the tinted tile until the PNG is present.
 */
export default function DomainIcon({
  domainName,
  domainNumber,
  size = 44,
  tint,
}: {
  domainName: string
  domainNumber: number
  size?: number
  /** Overrides the domain colour, where colour means grade (as EventIcon's). */
  tint?: string
}) {
  const slug = domainSlug(domainName)
  // Optimistic, mirroring EventIcon: an unprobed icon renders its mask straight
  // away rather than showing the domain-number fallback and swapping after
  // hydration. All ten domain PNGs exist; the probe is the error path.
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
    img.src = `/domain-icons/${slug}.png?v=${ICON_VERSION}`
  }, [slug])

  const c = tint ?? domainColor(domainNumber)
  const maskUrl = `url(/domain-icons/${slug}.png?v=${ICON_VERSION})`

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
        <span style={{
          fontFamily: 'var(--font-display)', fontSize: size * 0.42, lineHeight: 1, color: c,
        }}>{domainNumber}</span>
      )}
    </div>
  )
}
