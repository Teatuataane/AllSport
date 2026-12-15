'use client'

// ─── A player's face: photo, AllSport icon, or initial (v0.78.0.0) ───────────
//
// AvatarFace is what sits inside a circle; PlayerAvatar is the small plain
// circle used on the boards. HOME's ColourAvatar (components/HomeParts.tsx)
// keeps its colour ring and puts an AvatarFace inside it.

import { parseIcon, iconPath, initialOf } from '@/lib/avatar'
import { domainColor } from '@/lib/domainColours'
import { ICON_VERSION } from '@/components/EventIcon'

export function AvatarFace({ photo, icon, name, size, initialColor = 'var(--white)' }: {
  photo?: string | null
  icon?: string | null
  name: string | null | undefined
  /** Inner diameter in px. */
  size: number
  initialColor?: string
}) {
  if (photo) {
    return (
      // A plain <img>: the photo is a 256px file on Supabase Storage, already
      // the size it is drawn at, so next/image would add a round trip for nothing.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photo} alt="" width={size} height={size} loading="lazy" decoding="async"
        style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', display: 'block' }} />
    )
  }
  const parsed = parseIcon(icon)
  if (parsed) {
    const url = `url(${iconPath(parsed)}?v=${ICON_VERSION})`
    const s = Math.round(size * 0.66)
    return (
      <span aria-hidden style={{
        width: s, height: s, display: 'block', background: domainColor(parsed.domain),
        WebkitMaskImage: url, maskImage: url,
        WebkitMaskSize: 'contain', maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center', maskPosition: 'center',
      }} />
    )
  }
  return (
    <span aria-hidden style={{ fontFamily: 'var(--font-display)', fontSize: Math.round(size * 0.5), lineHeight: 1, color: initialColor }}>
      {initialOf(name)}
    </span>
  )
}

/** A small round avatar for lists and boards. */
export default function PlayerAvatar({ photo, icon, name, size = 32, ring = '#2a2a2a' }: {
  photo?: string | null
  icon?: string | null
  name: string | null | undefined
  size?: number
  ring?: string
}) {
  return (
    <span style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0, boxSizing: 'border-box',
      border: `2px solid ${ring}`, background: '#141414', overflow: 'hidden',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <AvatarFace photo={photo} icon={icon} name={name} size={size - 4} initialColor="#bbb" />
    </span>
  )
}
