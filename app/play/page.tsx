'use client'
// Where PLAY NOW and the kaiārahi's join QR land. The screen is shared with
// /login: see components/AuthEntry.tsx for why it asks "new or played before?".
import { Suspense } from 'react'
import AuthEntry from '@/components/AuthEntry'

export default function PlayPage() {
  return <Suspense><AuthEntry page="play" /></Suspense>
}
