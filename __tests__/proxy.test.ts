import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * proxy.ts (Next 16's name for middleware.ts) refreshes the Supabase session
 * on every request. Every rule below fails SILENTLY if dropped: players get
 * signed out at random, or Vercel's CDN caches one player's session cookie and
 * serves it to someone else. Only an assertion notices. See CLAUDE.md §2 and §5.
 */

const root = join(__dirname, '..')
const src = readFileSync(join(root, 'proxy.ts'), 'utf8')
// Comments mention getSession() on purpose; check code only.
const code = src
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .split('\n')
  .map((line) => line.replace(/^\s*\/\/.*$/, ''))
  .join('\n')

describe('proxy.ts', () => {
  it('is the only request hook (no middleware.ts beside it)', () => {
    expect(existsSync(join(root, 'middleware.ts'))).toBe(false)
    expect(existsSync(join(root, 'middleware.js'))).toBe(false)
  })

  it('exports proxy, not middleware', () => {
    expect(code).toMatch(/export async function proxy\(request: NextRequest\)/)
    expect(code).not.toMatch(/export (async )?function middleware/)
  })

  it('refreshes with getUser(), never getSession(), under the time limit', () => {
    expect(code).toMatch(/withTimeout\(supabase\.auth\.getUser\(\), GET_USER_TIMEOUT_MS\)/)
    expect(code).not.toMatch(/getSession\(/)
    expect(code).toMatch(/const GET_USER_TIMEOUT_MS = 4000/)
  })

  it('passes AUTH_COOKIE_OPTIONS', () => {
    expect(code).toMatch(/cookieOptions: AUTH_COOKIE_OPTIONS/)
  })

  it("forwards setAll's no-store headers onto the re-created response", () => {
    expect(code).toMatch(/setAll\(cookiesToSet, headers\)/)
    expect(code).toMatch(/Object\.entries\(headers \?\? \{\}\)\.forEach\(\(\[key, value\]\) =>\s*supabaseResponse\.headers\.set\(key, value\)/)
  })

  it('sets no runtime (next build fails if a proxy sets one)', () => {
    expect(code).not.toMatch(/runtime\s*:/)
  })

  it('keeps the matcher', () => {
    expect(src).toContain(
      "'/((?!_next/static|_next/image|favicon.ico|logo\\\\.png|.*\\\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'"
    )
  })
})
