// ─── Avatars: a photo, an AllSport icon, or the initial ──────────────────────
//
// Profile pictures (v0.78.0.0, Tāne 15 Dec 2026). Pure: no Supabase, no React.
//
// players.icon (already in players_public) holds the icon choice:
//   'event:<domain number>:<event slug>'  an event silhouette, in its domain colour
//   'domain:<domain number>'              a domain silhouette
// The domain number travels with the event slug so drawing an icon never needs
// the 154-event roster (lib/eventData.ts is large; the leaderboard keeps it out
// of its first load). Anything else, including the emoji of the old picker,
// reads as no icon, and the initial shows.
//
// A photo is a row in player_avatars naming '<player id>/<random id>.jpg' in
// the public 'avatars' bucket (migration 20261215004705). Juniors never have
// one: the database refuses it, and the app does not offer it.

/** Icon file slugs for domains 1 to 10 (public/domain-icons). Three keep their old names. */
export const DOMAIN_ICON_SLUGS = [
  'maximal-strength', 'calisthenics', 'power', 'speed', 'stamina',
  'aerobic-endurance', 'flexibility', 'body-awareness', 'coordination', 'aim-and-precision',
] as const

export type AvatarIcon =
  | { kind: 'event'; domain: number; slug: string }
  | { kind: 'domain'; domain: number; slug: string }

const DOMAIN_RE = '(10|[1-9])'
const EVENT_ICON = new RegExp(`^event:${DOMAIN_RE}:([a-z0-9]+(?:-[a-z0-9]+)*)$`)
const DOMAIN_ICON = new RegExp(`^domain:${DOMAIN_RE}$`)

export function parseIcon(icon: string | null | undefined): AvatarIcon | null {
  if (!icon) return null
  const e = EVENT_ICON.exec(icon)
  if (e) return { kind: 'event', domain: Number(e[1]), slug: e[2] }
  const d = DOMAIN_ICON.exec(icon)
  if (d) { const n = Number(d[1]); return { kind: 'domain', domain: n, slug: DOMAIN_ICON_SLUGS[n - 1] } }
  return null
}

export const eventIcon = (domain: number, slug: string) => `event:${domain}:${slug}`
export const domainIcon = (domain: number) => `domain:${domain}`

/** The image an icon masks with, under public/. */
export function iconPath(icon: AvatarIcon): string {
  return icon.kind === 'event' ? `/event-icons/${icon.slug}.png` : `/domain-icons/${icon.slug}.png`
}

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const PHOTO_PATH = new RegExp(`^(${UUID})/${UUID}\\.jpg$`)

/** Mirrors avatar_path_player() in SQL: the owner of a photo path, or null. */
export function photoOwner(path: string | null | undefined): string | null {
  const m = path ? PHOTO_PATH.exec(path) : null
  return m ? m[1] : null
}

/** A fresh file name for a player's new photo. A new name, never an overwrite,
 *  so a phone holding the old picture in its cache cannot show it under the new link. */
export function newPhotoPath(playerId: string, fileId: string): string {
  return `${playerId}/${fileId}.jpg`
}

/**
 * The public address of a photo. Null for a path that is not exactly ours:
 * the address is built here, never taken from a row, so a stored value can
 * never point an <img> somewhere else.
 */
export function photoUrl(supabaseUrl: string | undefined, path: string | null | undefined): string | null {
  if (!supabaseUrl || !photoOwner(path)) return null
  return `${supabaseUrl.replace(/\/$/, '')}/storage/v1/object/public/avatars/${path}`
}

/**
 * Who may have a photo: not a junior. The SQL rule (avatar_photo_allowed) is
 * the one that counts; this only decides whether the app offers the button.
 * A junior is the Juniors division or anyone turning 16 or under this NZ year;
 * a child profile with no birth date counts as one.
 */
export function photoAllowed(
  p: { division?: string | null; date_of_birth?: string | null; parent_id?: string | null; is_guest?: boolean | null },
  nzYear: number,
): boolean {
  if (p.is_guest) return false
  if (p.division === 'Juniors') return false
  if (!p.date_of_birth) return !p.parent_id
  return nzYear - Number(p.date_of_birth.slice(0, 4)) >= 17
}

/** The letter shown when there is neither photo nor icon. */
export function initialOf(name: string | null | undefined): string {
  const c = (name ?? '').trim().charAt(0)
  return c ? c.toUpperCase() : '?'
}

/** The longest edge a photo is stored at: a square, drawn at most ~60px wide. */
export const PHOTO_SIZE = 256
