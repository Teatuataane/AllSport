'use client'

// ─── The front door ──────────────────────────────────────────────────────────
// One screen behind PLAY NOW (/play) and SIGN IN (/login). Before 13 Dec 2026
// they were two different forms: /play opened on a bare sign-in form with
// "Register" as a grey tab, /login had the email link but dropped the join
// code, and neither said in words what the visitor should do. Every new player
// asked how to log in.
//
// Now: a heading that says what this is, Google first (it works for new and
// returning players alike), then one plain question with two big answers,
// "I'm new" and "I've played before". New players get a single button to the
// sign-up; returning players get email + password with the email link offered
// right there for a forgotten password. Rules in lib/authEntry.ts.

import { useEffect, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'
import GoogleSignInButton from '@/components/GoogleSignInButton'
import { RainbowText } from '@/components/ui'
import {
  afterSignIn, defaultMode, friendlyAuthError, registerHref,
  SIGNED_IN_BEFORE_KEY, type EntryMode,
} from '@/lib/authEntry'

function rememberSignedIn() {
  try { localStorage.setItem(SIGNED_IN_BEFORE_KEY, '1') } catch {}
}

// The flag only changes when this page itself signs someone in, and the page
// leaves straight after, so there is nothing to subscribe to.
const noSubscribe = () => () => {}
function readSignedInBefore(): boolean {
  try { return localStorage.getItem(SIGNED_IN_BEFORE_KEY) === '1' } catch { return false }
}

export default function AuthEntry({ page }: { page: 'play' | 'login' }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  const code = searchParams.get('code')
  const next = searchParams.get('next')
  const destination = afterSignIn(code, next)

  // null until the visitor picks, so the device's memory can choose the
  // default after mount without overriding a tap.
  const [picked, setPicked] = useState<EntryMode | null>(null)
  // Read from this device's memory. False on the server and in the hydrating
  // render, so the markup matches; the real answer follows straight after.
  const signedInBefore = useSyncExternalStore(noSubscribe, readSignedInBefore, () => false)
  const mode = picked ?? defaultMode(page, signedInBefore)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState<'password' | 'link' | null>(null)
  const [error, setError] = useState(
    searchParams.get('error') === 'auth'
      ? 'That sign-in link did not work or has expired. Try again below.'
      : '',
  )
  const [linkSentTo, setLinkSentTo] = useState<string | null>(null)

  useEffect(() => {
    // Already signed in: straight on, keeping any join code.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace(destination)
    })
    // Once per page view; `destination` comes from the URL, which this page
    // does not change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A sign-in with no players row (an email sign-up whose profile save waited
  // on the confirmation email) goes to finish the sign-up, not to an empty HOME.
  const goOn = async (userId: string) => {
    rememberSignedIn()
    const { data: existing } = await supabase
      .from('players').select('id').eq('id', userId).maybeSingle()
    router.push(existing ? destination : registerHref(code, next))
  }

  const signIn = async () => {
    if (!email || !password || loading) return
    setError('')
    setLoading('password')
    const { data, error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (err || !data.user) {
      setError(friendlyAuthError(err?.message))
      setLoading(null)
      return
    }
    await goOn(data.user.id)
  }

  const emailLink = async () => {
    if (loading) return
    if (!email.trim()) { setError('Type your email above first, then tap this again.'); return }
    setError('')
    setLoading('link')
    const callback = new URL('/auth/callback', window.location.origin)
    if (destination !== '/dashboard') callback.searchParams.set('next', destination)
    const { error: err } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      // A sign-in link never quietly makes an account: a typo would otherwise
      // create a second, empty one.
      options: { emailRedirectTo: callback.toString(), shouldCreateUser: false },
    })
    setLoading(null)
    if (err) { setError(friendlyAuthError(err.message)); return }
    rememberSignedIn()
    setLinkSentTo(email.trim())
  }

  const choose = (m: EntryMode) => { setPicked(m); setError(''); setLinkSentTo(null) }

  const inputStyle: React.CSSProperties = {
    width: '100%', background: 'var(--surface-2)', border: '1px solid var(--border-strong)',
    borderRadius: 10, padding: '14px', color: 'var(--white)', fontSize: 16,
    fontFamily: 'var(--font-body)', outline: 'none', boxSizing: 'border-box',
    transition: 'border-color 0.2s, box-shadow 0.2s',
  }
  const labelStyle: React.CSSProperties = {
    fontSize: 12, color: 'var(--grey-light)', display: 'block', marginBottom: 6,
    fontFamily: 'var(--font-label)', fontWeight: 600, letterSpacing: '0.12em',
    textTransform: 'uppercase',
  }
  const choiceStyle = (active: boolean): React.CSSProperties => ({
    flex: 1, minHeight: 64, padding: '10px 8px', borderRadius: 12, cursor: 'pointer',
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
    background: active ? 'var(--blue)' : 'var(--surface-2)',
    border: `1px solid ${active ? 'var(--blue)' : 'var(--border-strong)'}`,
    color: 'var(--white)', transition: 'background 0.15s, border-color 0.15s',
  })
  const linkButton: React.CSSProperties = {
    background: 'none', border: 'none', padding: 0, cursor: 'pointer',
    color: 'var(--blue)', fontFamily: 'var(--font-body)', fontSize: 14,
    textDecoration: 'underline', textUnderlineOffset: 3,
  }

  // SIGN IN on both, to match the bar's one button (Tāne, 13 Dec 2026). The
  // two answers below still carry newcomers to the sign-up.
  const heading = <>SIGN <RainbowText>IN</RainbowText></>

  return (
    <main style={{
      minHeight: '100vh', background: 'var(--dark)', color: 'var(--white)',
      display: 'flex', justifyContent: 'center', padding: '96px 20px 40px',
    }}>
      <style>{`.auth-entry input:focus { border-color: var(--blue) !important; box-shadow: 0 0 0 3px rgba(35,113,187,0.35); }`}</style>
      <div className="auth-entry" style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <h1 style={{ fontSize: 'clamp(44px, 12vw, 64px)', lineHeight: 0.95, margin: '0 0 10px' }}>{heading}</h1>
          <p style={{ color: 'var(--grey-light)', fontSize: 15, margin: 0, lineHeight: 1.5 }}>
            {code
              ? 'Sign in or make your account, and you will join the game straight after.'
              : 'Your account keeps your scores and colours. First time or back again, start here.'}
          </p>
        </div>

        <div style={{ height: 4, background: 'var(--rainbow)', borderRadius: '2px 2px 0 0' }} />
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)', borderTop: 'none',
          borderRadius: '0 0 12px 12px', padding: '24px 20px',
        }}>
          <GoogleSignInButton
            context={mode === 'new' ? 'signup' : 'signin'}
            onSignedIn={({ hasProfile }) => {
              rememberSignedIn()
              router.push(hasProfile ? destination : registerHref(code, next))
            }}
            onError={m => setError(friendlyAuthError(m))}
          />
          <p style={{ textAlign: 'center', color: 'var(--grey)', fontSize: 13, margin: '8px 0 0' }}>
            Quickest. Works whether you are new or have played before.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '20px 0 16px' }}>
            <div style={{ flex: 1, height: 1, background: 'var(--border-strong)' }} />
            <span style={{ color: 'var(--grey)', fontSize: 12, fontFamily: 'var(--font-label)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              or with your email
            </span>
            <div style={{ flex: 1, height: 1, background: 'var(--border-strong)' }} />
          </div>

          <div role="radiogroup" aria-label="Have you played before?" style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
            <button type="button" role="radio" aria-checked={mode === 'new'} onClick={() => choose('new')} className="press" style={choiceStyle(mode === 'new')}>
              <span style={{ fontFamily: 'var(--font-label)', fontWeight: 700, fontSize: 16, letterSpacing: '0.06em', textTransform: 'uppercase' }}>I&apos;m new</span>
              <span style={{ fontSize: 12, color: mode === 'new' ? 'var(--white)' : 'var(--grey)' }}>Make an account</span>
            </button>
            <button type="button" role="radio" aria-checked={mode === 'returning'} onClick={() => choose('returning')} className="press" style={choiceStyle(mode === 'returning')}>
              <span style={{ fontFamily: 'var(--font-label)', fontWeight: 700, fontSize: 16, letterSpacing: '0.06em', textTransform: 'uppercase' }}>I&apos;ve played before</span>
              <span style={{ fontSize: 12, color: mode === 'returning' ? 'var(--white)' : 'var(--grey)' }}>Sign in</span>
            </button>
          </div>

          {error && (
            <div role="alert" style={{
              background: 'rgba(234,71,66,0.08)', border: '1px solid rgba(234,71,66,0.4)',
              borderRadius: 8, padding: '12px 14px', marginBottom: 16,
              color: 'var(--red)', fontSize: 14, lineHeight: 1.5,
            }}>
              {error}
            </div>
          )}

          {mode === 'new' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ color: 'var(--grey-light)', fontSize: 14, lineHeight: 1.6, margin: 0 }}>
                It takes about two minutes. Have your date of birth handy. Playing is free; koha is welcome.
              </p>
              <Link href={registerHref(code, next)} className="btn btn-primary press" style={{
                display: 'flex', width: '100%', padding: 16, fontSize: 16, boxSizing: 'border-box',
              }}>
                Create my account
              </Link>
            </div>
          ) : linkSentTo ? (
            <div style={{ textAlign: 'center', padding: '8px 0' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, color: 'var(--green)', letterSpacing: '0.05em', marginBottom: 8 }}>
                Check your email
              </div>
              <p style={{ color: 'var(--grey-light)', fontSize: 14, lineHeight: 1.6, margin: '0 0 12px' }}>
                We sent a sign-in link to <strong style={{ color: 'var(--white)' }}>{linkSentTo}</strong>.
                Open it on this phone and tap the link. No password needed.
              </p>
              <button type="button" onClick={() => setLinkSentTo(null)} style={linkButton}>
                Use a different email
              </button>
            </div>
          ) : (
            <form
              onSubmit={e => { e.preventDefault(); signIn() }}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div>
                <label htmlFor="auth-email" style={labelStyle}>Email</label>
                <input
                  id="auth-email" type="email" autoComplete="email" inputMode="email"
                  value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com" style={inputStyle}
                />
              </div>
              <div>
                <label htmlFor="auth-password" style={labelStyle}>Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="auth-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password"
                    value={password} onChange={e => setPassword(e.target.value)}
                    placeholder="Your password" style={{ ...inputStyle, paddingRight: 72 }}
                  />
                  <button
                    type="button" onClick={() => setShowPassword(s => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', color: 'var(--grey-light)', cursor: 'pointer',
                      fontFamily: 'var(--font-label)', fontSize: 13, letterSpacing: '0.08em',
                      textTransform: 'uppercase', padding: '8px 10px',
                    }}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              <button
                type="submit" disabled={!email || !password || !!loading}
                className="btn btn-primary press"
                style={{
                  width: '100%', padding: 16, fontSize: 16,
                  opacity: !email || !password || loading ? 0.5 : 1,
                  cursor: !email || !password || loading ? 'not-allowed' : 'pointer',
                }}
              >
                {loading === 'password' ? 'Signing in...' : 'Sign in'}
              </button>
              <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--grey)', lineHeight: 1.6 }}>
                Forgot your password, or never set one?{' '}
                <button type="button" onClick={emailLink} disabled={loading === 'link'} style={linkButton}>
                  {loading === 'link' ? 'Sending...' : 'Email me a sign-in link'}
                </button>
              </div>
            </form>
          )}
        </div>

        <p style={{ textAlign: 'center', color: 'var(--grey)', fontSize: 13, marginTop: 20, lineHeight: 1.6 }}>
          Stuck? Ask the Kaiārahi at your game. They can help you sign in.
        </p>
      </div>
    </main>
  )
}
