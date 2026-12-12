// ─── The front door: pure rules ──────────────────────────────────────────────
// Shared by /play (where PLAY NOW lands) and /login. No Supabase or React here
// so it can be tested.
//
// Why this exists (Tāne, 13 Dec 2026): every new player asked how to log in.
// PLAY NOW opened a bare sign-in form with no heading, a password box whose
// placeholder looked already filled, and "Register" as a grey tab. A newcomer
// read it as "you need an account you don't have"; a returning player had no
// "Sign in" anywhere in the logged-out bar. The screen now asks one plain
// question first: new, or played before?

import { safeNext } from '@/lib/safeNext'

export type EntryMode = 'new' | 'returning'

/** Kept on the device after any successful sign-in or sign-up, so the door
 *  opens on "I've played before" next time. A flag only: no email, no id. */
export const SIGNED_IN_BEFORE_KEY = 'allsport_signed_in_before'

/**
 * Where to go once signed in. A join code (the kaiārahi's QR) wins, so the
 * player lands in the game; then a safe `next`; then HOME.
 */
export function afterSignIn(code: string | null, next: string | null): string {
  if (code) return `/dashboard?code=${encodeURIComponent(code)}`
  return safeNext(next)
}

/** The sign-up link, carrying the join code and `next` through. */
export function registerHref(code: string | null, next: string | null): string {
  const q = new URLSearchParams()
  if (code) q.set('code', code)
  if (next && safeNext(next) === next) q.set('next', next)
  const s = q.toString()
  return s ? `/register?${s}` : '/register'
}

/** The sign-in link, the same way round. */
export function signInHref(code: string | null, next: string | null): string {
  const q = new URLSearchParams()
  if (code) q.set('code', code)
  if (next && safeNext(next) === next) q.set('next', next)
  const s = q.toString()
  return s ? `/login?${s}` : '/login'
}

/** Which way the door opens when nobody has chosen yet. */
export function defaultMode(page: 'play' | 'login', signedInBefore: boolean): EntryMode {
  if (page === 'login') return 'returning'
  return signedInBefore ? 'returning' : 'new'
}

/**
 * Supabase's auth messages in plain words. Unknown messages pass through, so
 * nothing is hidden, but the common ones say what to do next.
 */
export function friendlyAuthError(message: string | null | undefined): string {
  const m = (message ?? '').toLowerCase()
  if (!m) return 'Something went wrong. Please try again.'
  if (m.includes('invalid login credentials')) {
    return 'That email and password do not match. Check them, or tap "Email me a sign-in link" below.'
  }
  if (m.includes('email not confirmed')) {
    return 'Your email is not confirmed yet. Find the email we sent when you signed up and tap its link, or use "Email me a sign-in link" below.'
  }
  if (m.includes('signups not allowed') || m.includes('user not found')) {
    return 'There is no account with that email yet. Tap "I\'m new" above to make one.'
  }
  if (m.includes('rate limit') || m.includes('only request this after')) {
    return 'Too many tries in a row. Wait a minute, then try again.'
  }
  if (m.includes('user already registered') || m.includes('already been registered')) {
    return 'That email already has an account. Sign in instead.'
  }
  if (m.includes('password should be at least')) {
    return 'Your password needs at least 6 characters.'
  }
  if (m.includes('unable to validate email') || m.includes('invalid email')) {
    return 'That email address does not look right. Check it and try again.'
  }
  if (m.includes('failed to fetch') || m.includes('network')) {
    return 'No connection. Check your internet and try again.'
  }
  return message as string
}

/**
 * A sign-up for an email that already has an account. With email confirmation
 * on, Supabase does not return an error (that would reveal who has an
 * account): it returns a user with no identities and sends nothing. Without
 * this check the player waited for an email that never came.
 */
export function isExistingAccountSignUp(user: { identities?: unknown[] | null } | null | undefined): boolean {
  return !!user && Array.isArray(user.identities) && user.identities.length === 0
}
