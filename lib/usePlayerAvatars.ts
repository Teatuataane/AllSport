'use client'

// ─── Photos and icons for the players on a screen (v0.78.0.0) ────────────────
//
// useAvatarPhotos: every photo, read once per page load (lib/avatarData.ts).
// usePlayerAvatars: photo and icon for a handful of players (a game's board),
// the icons read from players_public, which already carries players.icon.

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase-browser'
import { loadAvatarPhotos, type PhotoMap } from '@/lib/avatarData'

export type AvatarLook = { photo: string | null; icon: string | null }

const EMPTY: PhotoMap = new Map()

export function useAvatarPhotos(): PhotoMap {
  const [photos, setPhotos] = useState<PhotoMap>(EMPTY)
  useEffect(() => {
    let cancelled = false
    loadAvatarPhotos(createClient()).then(m => { if (!cancelled) setPhotos(m) })
    return () => { cancelled = true }
  }, [])
  return photos
}

// Icons already read this page load, shared by every board on the page.
const iconCache = new Map<string, string | null>()

/** After a player changes their icon, so the next board reads it again. */
export function forgetPlayerIcon(id: string) { iconCache.delete(id) }

export function usePlayerAvatars(ids: readonly string[]): (id: string) => AvatarLook {
  const photos = useAvatarPhotos()
  const key = [...new Set(ids)].sort().join(',')
  // A fresh Map on every read, so anything memoised on it sees the change.
  const [icons, setIcons] = useState<ReadonlyMap<string, string | null>>(() => new Map(iconCache))

  useEffect(() => {
    const missing = key ? key.split(',').filter(id => !iconCache.has(id)) : []
    if (!missing.length) return
    let cancelled = false
    createClient().from('players_public').select('id, icon').in('id', missing.slice(0, 150))
      .then(({ data, error }) => {
        if (error) return
        for (const id of missing) iconCache.set(id, null)
        for (const r of (data ?? []) as { id: string; icon: string | null }[]) iconCache.set(r.id, r.icon)
        if (!cancelled) setIcons(new Map(iconCache))
      })
    return () => { cancelled = true }
  }, [key])

  return (id: string) => ({ photo: photos.get(id) ?? null, icon: icons.get(id) ?? null })
}
