// ─── Avatar reads and writes (v0.78.0.0) ─────────────────────────────────────
//
// The rules are in lib/avatar.ts; the database refuses what they refuse
// (migration 20261215004705). Every read here treats a missing table as "no
// photos yet", so this code is safe to deploy before the migration.

import type { SupabaseClient } from '@supabase/supabase-js'
import { newPhotoPath, photoOwner, photoUrl } from '@/lib/avatar'

type PgError = { code?: string; message?: string } | null
const NOT_LIVE = new Set(['PGRST205', '42P01', '42703'])
const notLive = (e: PgError) => !!e && NOT_LIVE.has(e.code ?? '')

const BUCKET = 'avatars'
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL

/** Player id to photo address, for everyone with a photo. Public, a few hundred rows at most. */
export type PhotoMap = Map<string, string>

// One read per page load, shared by every screen that draws an avatar.
let shared: Promise<PhotoMap> | null = null

export function loadAvatarPhotos(supabase: SupabaseClient): Promise<PhotoMap> {
  if (!shared) {
    shared = (async () => {
      const { data, error } = await supabase.from('player_avatars').select('player_id, path')
      const map: PhotoMap = new Map()
      if (error) {
        // Not live yet, or a blip: no photos rather than a broken page. Retry next time.
        if (!notLive(error)) shared = null
        return map
      }
      for (const r of (data ?? []) as { player_id: string; path: string }[]) {
        const url = photoUrl(SUPABASE_URL, r.path)
        if (url && photoOwner(r.path) === r.player_id) map.set(r.player_id, url)
      }
      return map
    })()
  }
  return shared
}

/** After a write, so the next read sees it. */
export function forgetAvatarPhotos() { shared = null }

/** The current photo path of one player, or null. */
async function currentPath(supabase: SupabaseClient, playerId: string): Promise<string | null> {
  const { data } = await supabase.from('player_avatars').select('path').eq('player_id', playerId).maybeSingle()
  return (data as { path: string } | null)?.path ?? null
}

export type AvatarWrite = { ok: true; url: string | null } | { ok: false; message: string }

/**
 * Upload a new photo (already cropped to a square JPEG) and show it: file
 * first, then the row, then the old file goes. If the row fails, the new file
 * is taken back so nothing is left with no row pointing at it.
 */
export async function setAvatarPhoto(supabase: SupabaseClient, playerId: string, jpeg: Blob): Promise<AvatarWrite> {
  const old = await currentPath(supabase, playerId)
  const path = newPhotoPath(playerId, crypto.randomUUID())
  const up = await supabase.storage.from(BUCKET).upload(path, jpeg, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false })
  if (up.error) return { ok: false, message: refusal(up.error.message) }
  const row = await supabase.from('player_avatars')
    .upsert({ player_id: playerId, path, updated_at: new Date().toISOString() }, { onConflict: 'player_id' })
  if (row.error) {
    await supabase.storage.from(BUCKET).remove([path])
    return { ok: false, message: refusal(row.error.message) }
  }
  if (old && old !== path) await supabase.storage.from(BUCKET).remove([old])
  forgetAvatarPhotos()
  return { ok: true, url: photoUrl(SUPABASE_URL, path) }
}

/**
 * Take a photo down: the row (so no screen shows it), then the file. Used by
 * the player, a parent, a head removing a bad photo, and before erasure.
 */
export async function removeAvatarPhoto(supabase: SupabaseClient, playerId: string): Promise<AvatarWrite> {
  const path = await currentPath(supabase, playerId)
  const del = await supabase.from('player_avatars').delete().eq('player_id', playerId)
  if (del.error && !notLive(del.error)) return { ok: false, message: del.error.message }
  // Any file in the player's folder, not only the current one: a failed
  // upload or an interrupted swap can leave one behind.
  const listed = await supabase.storage.from(BUCKET).list(playerId, { limit: 100 })
  const files = new Set<string>(path ? [path] : [])
  for (const f of listed.data ?? []) files.add(`${playerId}/${f.name}`)
  if (files.size) {
    const rm = await supabase.storage.from(BUCKET).remove([...files])
    if (rm.error) return { ok: false, message: rm.error.message }
  }
  forgetAvatarPhotos()
  return { ok: true, url: null }
}

/** Every photo showing, newest first, for a head to look over. */
export async function listAvatarPhotos(supabase: SupabaseClient): Promise<{ playerId: string; url: string; updatedAt: string }[] | null> {
  const { data, error } = await supabase.from('player_avatars')
    .select('player_id, path, updated_at').order('updated_at', { ascending: false })
  if (error) return notLive(error) ? [] : null
  return ((data ?? []) as { player_id: string; path: string; updated_at: string }[])
    .flatMap(r => {
      const url = photoUrl(SUPABASE_URL, r.path)
      return url ? [{ playerId: r.player_id, url, updatedAt: r.updated_at }] : []
    })
}

function refusal(message: string): string {
  return /row-level security|42501/i.test(message)
    ? 'Photos are for adult players. Juniors can choose an icon.'
    : message
}
