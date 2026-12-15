'use client'

// ─── Choose your picture (v0.78.0.0, Tāne 15 Dec 2026) ───────────────────────
//
// An adult uploads a photo or picks an AllSport icon; a junior picks an icon
// only (the database refuses a junior's photo, this only hides the button).
// Both save at once, without the profile's Save button.

import { useRef, useState } from 'react'
import { createClient } from '@/lib/supabase-browser'
import { DOMAIN_ORDER, getEventsByDomain } from '@/lib/eventData'
import { domainColor } from '@/lib/domainColours'
import { domainIcon, eventIcon, parseIcon } from '@/lib/avatar'
import { setAvatarPhoto, removeAvatarPhoto } from '@/lib/avatarData'
import { squareJpeg } from '@/lib/avatarImage'
import { forgetPlayerIcon, useAvatarPhotos } from '@/lib/usePlayerAvatars'
import { AvatarFace } from '@/components/Avatar'

const supabase = createClient()
const EVENTS_BY_DOMAIN = getEventsByDomain()

const label: React.CSSProperties = {
  fontSize: 12, color: '#777', fontFamily: 'var(--font-label)', letterSpacing: '0.1em', textTransform: 'uppercase',
}
const smallBtn: React.CSSProperties = {
  background: 'none', border: '1px solid #2a2a2a', borderRadius: 8, cursor: 'pointer', color: '#bbb',
  fontFamily: 'var(--font-label)', fontSize: 13, letterSpacing: '0.06em', padding: '8px 12px', minHeight: 40,
}

export default function AvatarPicker({ playerId, name, icon, photoAllowed, onIcon }: {
  playerId: string
  name: string
  icon: string | null
  /** An adult: the photo button shows. */
  photoAllowed: boolean
  /** The icon now saved, so the page's form keeps it. */
  onIcon: (icon: string | null) => void
}) {
  const photos = useAvatarPhotos()
  // undefined: as loaded; null: just removed; a string: just uploaded.
  const [photoNow, setPhotoNow] = useState<string | null | undefined>(undefined)
  const photo = photoNow === undefined ? photos.get(playerId) ?? null : photoNow
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const parsed = parseIcon(icon)
  const [domain, setDomain] = useState<number | null>(parsed?.domain ?? null)
  const file = useRef<HTMLInputElement>(null)

  const saveIcon = async (next: string | null) => {
    setError('')
    const { error: e } = await supabase.from('players').update({ icon: next }).eq('id', playerId)
    if (e) { setError(e.message); return }
    forgetPlayerIcon(playerId)
    onIcon(next)
  }

  const upload = async (f: File | undefined) => {
    if (!f) return
    setBusy(true); setError('')
    try {
      const jpeg = await squareJpeg(f)
      const r = await setAvatarPhoto(supabase, playerId, jpeg)
      if (r.ok) setPhotoNow(r.url)
      else setError(r.message)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not use that picture.')
    }
    setBusy(false)
    if (file.current) file.current.value = ''
  }

  const removePhoto = async () => {
    setBusy(true); setError('')
    const r = await removeAvatarPhoto(supabase, playerId)
    if (r.ok) setPhotoNow(null)
    else setError(r.message)
    setBusy(false)
  }

  const tile = (on: boolean, colour: string): React.CSSProperties => ({
    background: on ? '#1a1a2e' : '#0a0a0a', border: `2px solid ${on ? colour : '#222'}`, borderRadius: 10,
    padding: 6, cursor: 'pointer', aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center',
  })

  return (
    <div id="picture" style={{ background: '#111', border: '1px solid #1e1e1e', borderRadius: 16, padding: 22, marginBottom: 16, scrollMarginTop: 'calc(var(--site-bar-h, 56px) + 12px)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginBottom: 18 }}>
        <div style={{
          width: 72, height: 72, borderRadius: '50%', overflow: 'hidden', flexShrink: 0, background: '#1a1a1a',
          border: '2px solid #333', display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <AvatarFace photo={photo} icon={icon} name={name} size={68} initialColor="#888" />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, letterSpacing: '0.04em' }}>{name}</div>
          {photoAllowed && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="press" style={smallBtn} disabled={busy} onClick={() => file.current?.click()}>
                {busy ? 'Saving…' : photo ? 'Change photo' : 'Add a photo'}
              </button>
              {photo && (
                <button type="button" className="press" style={smallBtn} disabled={busy} onClick={removePhoto}>Remove photo</button>
              )}
              <input ref={file} type="file" accept="image/*" hidden onChange={e => upload(e.target.files?.[0])} />
            </div>
          )}
        </div>
      </div>

      {photoAllowed && (
        <p style={{ fontSize: 13, color: '#888', lineHeight: 1.5, margin: '0 0 16px' }}>
          Your photo shows beside your name for everyone, on the leaderboard and in games. Use one of you.
          A head Kaiwhakawā can take a photo down.
        </p>
      )}
      {error && <p role="alert" style={{ fontSize: 13, color: '#EA4742', margin: '0 0 12px' }}>{error}</p>}

      <div style={{ ...label, marginBottom: 10 }}>{photoAllowed ? 'Or choose an icon' : 'Choose your icon'}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
        {DOMAIN_ORDER.map((d, i) => {
          const n = i + 1
          const on = domain === n
          return (
            <button key={d} type="button" className="press" aria-label={d} aria-pressed={on}
              onClick={() => setDomain(on ? null : n)} style={tile(on, domainColor(n))}>
              <AvatarFace icon={domainIcon(n)} name={d} size={40} />
            </button>
          )
        })}
      </div>

      {domain != null && (
        <div style={{ marginTop: 14 }}>
          <div style={{ ...label, marginBottom: 10 }}>{DOMAIN_ORDER[domain - 1]}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
            {[{ key: domainIcon(domain), name: DOMAIN_ORDER[domain - 1] },
              ...(EVENTS_BY_DOMAIN[DOMAIN_ORDER[domain - 1]] ?? []).map(e => ({ key: eventIcon(domain, e.slug), name: e.name }))]
              .map(o => {
                const on = icon === o.key
                return (
                  <button key={o.key} type="button" className="press" aria-label={o.name} aria-pressed={on} title={o.name}
                    onClick={() => saveIcon(on ? null : o.key)} style={tile(on, domainColor(domain))}>
                    <AvatarFace icon={o.key} name={o.name} size={40} />
                  </button>
                )
              })}
          </div>
        </div>
      )}

      {icon && (
        <button type="button" onClick={() => saveIcon(null)} style={{ ...smallBtn, border: 'none', padding: '8px 0', marginTop: 8 }}>
          Remove icon
        </button>
      )}
      {photo && icon && (
        <p style={{ fontSize: 12, color: '#666', margin: '6px 0 0' }}>Your photo shows while you have one; the icon shows if you remove it.</p>
      )}
    </div>
  )
}
