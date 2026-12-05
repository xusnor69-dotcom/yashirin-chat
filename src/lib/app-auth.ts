import 'server-only'

import config from '@payload-config'
import { cookies } from 'next/headers'
import { getPayload } from 'payload'

const APP_SESSION = 'app-session'

export async function getCurrentUser() {
  const token = (await cookies()).get(APP_SESSION)?.value
  if (!token) return null
  const payload = await getPayload({ config })
  const { user } = await payload.auth({
    headers: new Headers({ Authorization: `JWT ${token}` }),
  })
  return user?.collection === 'users' ? user : null
}

export async function loginAppUser(profile: 'xusnor' | 'kumushbibi', password: string) {
  const payload = await getPayload({ config })
  const result = await payload.login({
    collection: 'users',
    data: { email: `${profile}@maxfiy.chat`, password },
    overrideAccess: false,
  })
  if (!result.token || !result.user) throw new Error('Login failed')
  ;(await cookies()).set(APP_SESSION, result.token, {
    httpOnly: true,
    maxAge: result.exp ? Math.max(0, result.exp - Math.floor(Date.now() / 1000)) : 60 * 60 * 24 * 7,
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  })
  return result.user
}

export async function logoutAppUser() {
  ;(await cookies()).delete(APP_SESSION)
}
