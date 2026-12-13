/**
 * Only allow redirecting to a path on this site.
 *
 * `${origin}${next}` looks safe but is not: `next=@evil.com` builds
 * "https://allsport.nz@evil.com", where "allsport.nz" is parsed as userinfo and
 * the real host is evil.com. `next=//evil.com` is the protocol-relative variant.
 *
 * Pure, so the sign-in screens (client) and /auth/callback (server) share one
 * guard. It used to live in the route file, which a client component cannot
 * import without pulling in next/server.
 */
export function safeNext(next: string | null | undefined): string {
  if (!next) return '/dashboard'
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) {
    return '/dashboard'
  }
  return next
}
