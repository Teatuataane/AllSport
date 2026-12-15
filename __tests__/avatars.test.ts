// ── Profile pictures (v0.78.0.0) ────────────────────────────────────────────
// What this pins:
//   1. The icon and photo-path rules in lib/avatar.ts, and that they mirror
//      avatar_path_player() and the junior rule in migration 20261215004705.
//   2. The migration: a public bucket, writes only by the player or a parent
//      and never for a junior, removal also by a head, RLS on, no anon writes.
//   3. Erasure keeps every step of the last definition and adds the photo.
//   4. The service key stays out of it, and the app never builds a photo
//      address from anything but the path rule.

import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import {
  DOMAIN_ICON_SLUGS, parseIcon, eventIcon, domainIcon, iconPath, photoOwner, photoUrl, newPhotoPath, photoAllowed, initialOf,
} from '@/lib/avatar'
import { DOMAIN_ORDER, EVENTS } from '@/lib/eventData'

const dir = 'supabase/migrations'
const sql = readFileSync(`${dir}/20261215004705_player_avatars.sql`, 'utf8')
const fnOf = (src: string) => src.match(/CREATE OR REPLACE FUNCTION public\.delete_my_account[\s\S]*?\n\$function\$;/)![0]

const A = '8e98fb36-43d9-4069-b5f5-f8d164526508'
const F = '11111111-2222-4333-8444-555555555555'

describe('icons', () => {
  it('reads an event icon and a domain icon', () => {
    expect(parseIcon(eventIcon(1, 'deadlift'))).toEqual({ kind: 'event', domain: 1, slug: 'deadlift' })
    expect(parseIcon(domainIcon(10))).toEqual({ kind: 'domain', domain: 10, slug: 'aim-and-precision' })
    expect(iconPath(parseIcon('domain:6')!)).toBe('/domain-icons/aerobic-endurance.png')
    expect(iconPath(parseIcon('event:3:box-jump')!)).toBe('/event-icons/box-jump.png')
  })

  it('reads an old emoji, a bad domain or a path trick as no icon', () => {
    for (const v of ['🏉', '', null, undefined, 'domain:0', 'domain:11', 'event:1:../x', 'event:1:Deadlift', 'event:11:deadlift', 'photo:x'])
      expect(parseIcon(v as string | null)).toBeNull()
  })

  it('has an icon file for every domain and every event', () => {
    const domains = readdirSync('public/domain-icons')
    expect(DOMAIN_ICON_SLUGS).toHaveLength(DOMAIN_ORDER.length)
    for (const slug of DOMAIN_ICON_SLUGS) expect(domains, slug).toContain(`${slug}.png`)
    const events = readdirSync('public/event-icons')
    for (const e of EVENTS) {
      expect(events, e.slug).toContain(`${e.slug}.png`)
      expect(parseIcon(eventIcon(e.domainNumber, e.slug)), e.slug).not.toBeNull()
    }
  })

  it('initial', () => {
    expect(initialOf(' tāne')).toBe('T')
    expect(initialOf('')).toBe('?')
  })
})

describe('photo paths', () => {
  it('names a new file in the player folder, and finds the owner back', () => {
    const p = newPhotoPath(A, F)
    expect(p).toBe(`${A}/${F}.jpg`)
    expect(photoOwner(p)).toBe(A)
  })

  it('refuses anything else, as the SQL does', () => {
    for (const p of [`${A}/x.jpg`, `${A}/${F}.png`, `../${A}/${F}.jpg`, `${A}/${F}.jpg?x`, `https://evil/${A}/${F}.jpg`, `${A.toUpperCase()}/${F}.jpg`])
      expect(photoOwner(p), p).toBeNull()
    expect(sql).toContain(`'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.jpg$'`)
  })

  it('builds the address itself, only from a good path', () => {
    expect(photoUrl('https://x.supabase.co/', `${A}/${F}.jpg`)).toBe(`https://x.supabase.co/storage/v1/object/public/avatars/${A}/${F}.jpg`)
    expect(photoUrl('https://x.supabase.co', 'https://evil.example/a.jpg')).toBeNull()
    expect(photoUrl(undefined, `${A}/${F}.jpg`)).toBeNull()
  })
})

describe('who may have a photo', () => {
  const y = 2026
  it('an adult yes, a junior no', () => {
    expect(photoAllowed({ division: "Men's", date_of_birth: '1990-04-01' }, y)).toBe(true)
    expect(photoAllowed({ division: "Women's", date_of_birth: null }, y)).toBe(true)
    expect(photoAllowed({ division: 'Juniors', date_of_birth: '1990-04-01' }, y)).toBe(false)
    // Turns 16 this year: a junior. Turns 17: not.
    expect(photoAllowed({ division: "Men's", date_of_birth: '2010-12-31' }, y)).toBe(false)
    expect(photoAllowed({ division: "Men's", date_of_birth: '2009-01-01' }, y)).toBe(true)
    // A child profile with no birth date counts as a junior; a guest never has one.
    expect(photoAllowed({ division: "Men's", date_of_birth: null, parent_id: A }, y)).toBe(false)
    expect(photoAllowed({ division: "Men's", date_of_birth: '1990-01-01', is_guest: true }, y)).toBe(false)
  })

  it('mirrors the SQL rule', () => {
    const fn = sql.slice(sql.indexOf('FUNCTION public.avatar_photo_allowed'), sql.indexOf('FUNCTION public.avatar_remove_allowed'))
    expect(fn).toMatch(/SECURITY DEFINER\s+SET search_path = public/)
    expect(fn).toMatch(/p\.id = auth\.uid\(\) OR p\.parent_id = auth\.uid\(\)/)
    expect(fn).toContain("coalesce(p.division, '') <> 'Juniors'")
    expect(fn).toContain('NOT (p.parent_id IS NOT NULL AND p.date_of_birth IS NULL)')
    expect(fn).toMatch(/- date_part\('year', p\.date_of_birth\) >= 17/)
    expect(fn).toContain('coalesce(p.is_guest, false) = false')
    // Not can_log_for: that lets a head act for anyone, and a head only removes.
    expect(fn).not.toContain('can_log_for')
    expect(fn).not.toContain('is_judge')
  })
})

describe('the migration', () => {
  it('a public bucket, small JPEGs only', () => {
    expect(sql).toMatch(/VALUES \('avatars', 'avatars', true, 300000, ARRAY\['image\/jpeg'\]\)/)
  })

  it('upload by the player or a parent, never for a junior; removal also by a head; no overwrite', () => {
    expect(sql).toMatch(/CREATE POLICY avatars_insert ON storage\.objects FOR INSERT TO authenticated\s+WITH CHECK \(bucket_id = 'avatars'\s+AND public\.avatar_photo_allowed\(public\.avatar_path_player\(name\)\)\)/)
    expect(sql).toMatch(/CREATE POLICY avatars_delete ON storage\.objects FOR DELETE TO authenticated\s+USING \(bucket_id = 'avatars'\s+AND public\.avatar_remove_allowed\(public\.avatar_path_player\(name\)\)\)/)
    expect(sql).not.toMatch(/ON storage\.objects FOR UPDATE/)
    const remove = sql.slice(sql.indexOf('FUNCTION public.avatar_remove_allowed'), sql.indexOf('REVOKE ALL ON FUNCTION'))
    expect(remove).toContain('public.is_judge()')
  })

  it('player_avatars: RLS, public read, writes as for the bucket, the path in the player folder', () => {
    expect(sql).toContain('ALTER TABLE public.player_avatars ENABLE ROW LEVEL SECURITY;')
    expect(sql).toContain('CONSTRAINT player_avatars_path_own CHECK (public.avatar_path_player(path) = player_id)')
    expect(sql).toMatch(/GRANT SELECT ON public\.player_avatars TO anon, authenticated;/)
    expect(sql).toMatch(/GRANT INSERT, UPDATE, DELETE ON public\.player_avatars TO authenticated;/)
    expect(sql).not.toMatch(/GRANT [^;]*(INSERT|UPDATE|DELETE)[^;]* ON public\.player_avatars TO [^;]*anon/)
    expect(sql).toMatch(/player_avatars_insert[\s\S]*?WITH CHECK \(public\.avatar_photo_allowed\(player_id\)\)/)
    expect(sql).toMatch(/player_avatars_update[\s\S]*?USING \(public\.avatar_photo_allowed\(player_id\)\)\s+WITH CHECK \(public\.avatar_photo_allowed\(player_id\)\)/)
    expect(sql).toMatch(/player_avatars_delete[\s\S]*?USING \(public\.avatar_remove_allowed\(player_id\)\)/)
  })

  it('anon cannot run the checks', () => {
    expect(sql).toContain('REVOKE ALL ON FUNCTION public.avatar_photo_allowed(uuid) FROM PUBLIC, anon;')
    expect(sql).toContain('REVOKE ALL ON FUNCTION public.avatar_remove_allowed(uuid) FROM PUBLIC, anon;')
  })

  it('does not touch players_public', () => {
    expect(sql).not.toMatch(/VIEW\s+(public\.)?players_public/i)
  })
})

describe('erasure', () => {
  const before = fnOf(readFileSync(`${dir}/20261125231115_former_players.sql`, 'utf8'))
  const now = fnOf(sql)

  it('keeps every step the live definition had', () => {
    const steps = (fn: string) => fn.split('\n').map(l => l.trim()).filter(l => /^(DELETE FROM|UPDATE|PERFORM|INSERT INTO|IF |FOREACH|[a-z_]+\s+= )/.test(l))
    for (const step of steps(before)) expect(now, step).toContain(step)
  })

  it('takes the photo row, and the profile page removes the files first', () => {
    expect(now).toContain('DELETE FROM player_avatars WHERE player_id = v_target;')
    const page = readFileSync('app/profile/page.tsx', 'utf8')
    expect(page.indexOf('removeAvatarPhoto(supabase, id)')).toBeGreaterThan(-1)
    expect(page.indexOf('removeAvatarPhoto(supabase, id)')).toBeLessThan(page.indexOf("rpc('delete_my_account'"))
  })
})

describe('the app', () => {
  it('reads the table as its own query and survives it missing', () => {
    const data = readFileSync('lib/avatarData.ts', 'utf8')
    expect(data).toContain("'PGRST205'")
    expect(data).not.toMatch(/supabase-admin|SERVICE_ROLE/)
  })

  it('builds every photo address through photoUrl', () => {
    for (const f of ['lib/avatarData.ts', 'components/Avatar.tsx', 'components/AvatarPicker.tsx', 'app/components/PhotosPanel.tsx']) {
      expect(readFileSync(f, 'utf8'), f).not.toContain('/storage/v1/object/public')
    }
  })

  it('offers no emoji any more', () => {
    expect(readFileSync('app/profile/page.tsx', 'utf8')).not.toContain('PLAYER_ICONS')
  })

  // v0.78.1.1: the family tabs and the judge's player list still printed
  // players.icon as text (fine for an emoji, "event:1:pause-squat" now).
  it('never prints an icon value as text', () => {
    const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(d =>
      d.isDirectory() ? (d.name === 'node_modules' ? [] : files(`${dir}/${d.name}`))
        : d.name.endsWith('.tsx') ? [`${dir}/${d.name}`] : [])
    // A JSX child such as {player.icon || initial}: a brace opening the line or following a tag.
    const raw = /(^|>)\s*\{\s*[\w.?]*\bicon\s*(\|\||\?\?)/
    for (const f of [...files('app'), ...files('components')]) {
      const hits = readFileSync(f, 'utf8').split('\n').filter(l => raw.test(l.trim()))
      expect(hits, f).toEqual([])
    }
  })
})
