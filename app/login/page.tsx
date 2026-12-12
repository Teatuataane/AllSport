'use client'
// The same front door as /play (components/AuthEntry.tsx), opened on
// "I've played before". /auth/callback sends ?error=auth here.
import { Suspense } from 'react'
import AuthEntry from '@/components/AuthEntry'

export default function Login() {
  return <Suspense><AuthEntry page="login" /></Suspense>
}
