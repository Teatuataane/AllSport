'use client'

// ─── Kaiārahi panel: profile photos (head Kaiwhakawā only, v0.78.0.0) ────────
// Tāne, 15 Dec 2026: photos show at once, nobody approves them first, and a
// head takes a bad one down. Every photo showing, newest first, each with
// Remove. Removing deletes the row (so no screen shows it) and the file; the
// player can still choose an icon or upload another.

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase-browser'
import { listAvatarPhotos, removeAvatarPhoto } from '@/lib/avatarData'

type Photo = { playerId: string; url: string; updatedAt: string; name: string }

export default function PhotosPanel() {
  const [supabase] = useState(() => createClient())
  const [photos, setPhotos] = useState<Photo[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [confirm, setConfirm] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let gone = false
    ;(async () => {
      const list = await listAvatarPhotos(supabase)
      if (gone) return
      if (!list) { setFailed(true); return }
      const ids = list.map(p => p.playerId)
      const names = new Map<string, string>()
      if (ids.length) {
        const { data } = await supabase.from('players_public').select('id, display_name, username').in('id', ids)
        for (const r of (data ?? []) as { id: string; display_name: string | null; username: string | null }[]) {
          names.set(r.id, r.display_name || r.username || 'Player')
        }
      }
      if (!gone) setPhotos(list.map(p => ({ ...p, name: names.get(p.playerId) ?? 'Player' })))
    })()
    return () => { gone = true }
  }, [supabase])

  const remove = async (id: string) => {
    setBusy(id); setError('')
    const r = await removeAvatarPhoto(supabase, id)
    if (r.ok) setPhotos(ps => ps && ps.filter(p => p.playerId !== id))
    else setError(r.message)
    setBusy(null); setConfirm(null)
  }

  return (
    <div id="photos" style={{ background: '#111', border: '1px solid #1e1e1e', borderRadius: 12, padding: 20, marginBottom: 20 }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, letterSpacing: '0.05em', lineHeight: 1 }}>Photos</div>
      <div style={{ fontSize: 13, color: '#888', marginTop: 6 }}>
        Every profile photo showing, newest first. Take down any that is not a fair picture of the player.
      </div>
      {error && <p role="alert" style={{ fontSize: 13, color: '#EA4742', margin: '10px 0 0' }}>{error}</p>}
      {failed && <p style={{ fontSize: 13, color: '#888', margin: '12px 0 0' }}>Could not read the photos. Try again later.</p>}
      {photos && photos.length === 0 && <p style={{ fontSize: 13, color: '#888', margin: '12px 0 0' }}>No photos yet.</p>}
      {photos && photos.length > 0 && (
        <ul style={{ listStyle: 'none', margin: '14px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {photos.map(p => (
            <li key={p.playerId} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 10px', background: '#0a0a0a', border: '1px solid #1e1e1e', borderRadius: 10 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`Photo of ${p.name}`} width={56} height={56} loading="lazy"
                style={{ width: 56, height: 56, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, color: '#fff', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
                <div style={{ fontSize: 12, color: '#777' }}>{new Date(p.updatedAt).toLocaleDateString('en-NZ', { timeZone: 'Pacific/Auckland', day: 'numeric', month: 'short', year: 'numeric' })}</div>
              </div>
              {confirm === p.playerId ? (
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="press" disabled={busy === p.playerId} onClick={() => remove(p.playerId)}
                    style={{ background: '#EA4742', color: '#fff', border: 'none', borderRadius: 8, padding: '0 12px', minHeight: 40, cursor: 'pointer', fontFamily: 'var(--font-label)', fontWeight: 700, fontSize: 13 }}>
                    {busy === p.playerId ? 'Removing…' : 'Remove'}
                  </button>
                  <button type="button" className="press" onClick={() => setConfirm(null)}
                    style={{ background: 'none', color: '#bbb', border: '1px solid #2a2a2a', borderRadius: 8, padding: '0 12px', minHeight: 40, cursor: 'pointer', fontFamily: 'var(--font-label)', fontSize: 13 }}>
                    Keep
                  </button>
                </div>
              ) : (
                <button type="button" className="press" onClick={() => setConfirm(p.playerId)}
                  style={{ background: 'none', color: '#bbb', border: '1px solid #2a2a2a', borderRadius: 8, padding: '0 12px', minHeight: 40, cursor: 'pointer', fontFamily: 'var(--font-label)', fontSize: 13 }}>
                  Take down
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
