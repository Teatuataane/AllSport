import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  afterSignIn, registerHref, signInHref, defaultMode, friendlyAuthError, isExistingAccountSignUp,
} from '@/lib/authEntry'

describe('the front door', () => {
  it('a join code wins, then a safe next, then HOME', () => {
    expect(afterSignIn('AB12', '/prs')).toBe('/dashboard?code=AB12')
    expect(afterSignIn(null, '/vote/x')).toBe('/vote/x')
    expect(afterSignIn(null, '//evil.com')).toBe('/dashboard')
    expect(afterSignIn(null, null)).toBe('/dashboard')
  })

  it('carries the code and a safe next between sign-up and sign-in', () => {
    expect(registerHref('AB12', null)).toBe('/register?code=AB12')
    expect(signInHref(null, '/prs')).toBe('/login?next=%2Fprs')
    expect(signInHref(null, '@evil.com')).toBe('/login')
    expect(registerHref(null, null)).toBe('/register')
  })

  it('PLAY NOW opens on "new" unless this device has signed in before; /login on sign in', () => {
    expect(defaultMode('play', false)).toBe('new')
    expect(defaultMode('play', true)).toBe('returning')
    expect(defaultMode('login', false)).toBe('returning')
  })

  it('turns Supabase messages into what to do next', () => {
    expect(friendlyAuthError('Invalid login credentials')).toMatch(/do not match/)
    expect(friendlyAuthError('Email not confirmed')).toMatch(/not confirmed/)
    expect(friendlyAuthError('Signups not allowed for otp')).toMatch(/no account/)
    expect(friendlyAuthError('Something odd')).toBe('Something odd')
  })

  it('spots a sign-up for an email that already has an account', () => {
    expect(isExistingAccountSignUp({ identities: [] })).toBe(true)
    expect(isExistingAccountSignUp({ identities: [{}] })).toBe(false)
    expect(isExistingAccountSignUp(null)).toBe(false)
  })

  it('/play and /login are one screen, and the one bar button says SIGN IN', () => {
    expect(readFileSync('app/play/page.tsx', 'utf8')).toMatch(/<AuthEntry page="play"/)
    expect(readFileSync('app/login/page.tsx', 'utf8')).toMatch(/<AuthEntry page="login"/)
    expect(readFileSync('components/Navbar.tsx', 'utf8')).toMatch(/href="\/play"[\s\S]{0,400}SIGN IN/)
    expect(readFileSync('components/Navbar.tsx', 'utf8')).not.toMatch(/PLAY NOW\s*<\/Link>/)
  })
})
