import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { AUTH_COOKIE_OPTIONS } from '@/lib/supabase-cookies'

import { safeNext } from '@/lib/safeNext'

// Re-exported so the existing open-redirect tests keep their import path.
export { safeNext }

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = safeNext(searchParams.get('next'))

  // Cache headers Supabase supplies whenever it writes auth cookies. Applied to
  // whichever redirect we return, so no CDN can cache a session token.
  let authCacheHeaders: Record<string, string> = {}

  const redirect = (to: string) => {
    const response = NextResponse.redirect(to)
    Object.entries(authCacheHeaders).forEach(([key, value]) =>
      response.headers.set(key, value)
    )
    return response
  }

  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookieOptions: AUTH_COOKIE_OPTIONS,
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet, headers) {
            authCacheHeaders = headers ?? {}
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch {}
          },
        },
      }
    )
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error && data.user) {
      // Check if a player profile exists
      const { data: existing } = await supabase
        .from('players')
        .select('id')
        .eq('id', data.user.id)
        .maybeSingle()

      if (!existing) {
        // No profile yet — send to registration to complete their details
        return redirect(`${origin}/register`)
      }

      return redirect(`${origin}${next}`)
    }
  }

  return redirect(`${origin}/login?error=auth`)
}
