import { timingSafeEqual } from 'node:crypto'
import {
  clearStateCookie,
  getInstagramProfile,
  instagramConfig,
  redirectToApp,
  sendMethodNotAllowed,
  writeSessionCookie,
} from '../../server/instagram.js'

function queryValue(value) {
  return Array.isArray(value) ? value[0] : value
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return sendMethodNotAllowed(res, ['GET'])

  try {
    const { appId, appSecret, redirectUri } = instagramConfig()
    const stateCookie = (req.headers.cookie || '')
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${process.env.NODE_ENV === 'production' ? '__Host-' : ''}ig_oauth_state=`))
      ?.split('=')
      .slice(1)
      .join('=')
    const returnedState = queryValue(req.query.state)
    clearStateCookie(res)

    if (
      !stateCookie
      || !returnedState
      || stateCookie.length !== returnedState.length
      || !timingSafeEqual(Buffer.from(stateCookie), Buffer.from(returnedState))
    ) {
      return redirectToApp(res, 'instagram=error')
    }

    const code = queryValue(req.query.code)
    if (!code || queryValue(req.query.error)) {
      return redirectToApp(res, 'instagram=error')
    }

    const form = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
      code,
    })
    const shortTokenResponse = await fetch('https://api.instagram.com/oauth/access_token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
      cache: 'no-store',
    })
    const shortToken = await shortTokenResponse.json().catch(() => ({}))
    if (!shortTokenResponse.ok || !shortToken.access_token) {
      return redirectToApp(res, 'instagram=error')
    }

    const tokenUrl = new URL('https://graph.instagram.com/access_token')
    tokenUrl.searchParams.set('grant_type', 'ig_exchange_token')
    tokenUrl.searchParams.set('client_secret', appSecret)
    tokenUrl.searchParams.set('access_token', shortToken.access_token)
    const longTokenResponse = await fetch(tokenUrl, { cache: 'no-store' })
    const longToken = await longTokenResponse.json().catch(() => ({}))
    if (!longTokenResponse.ok || !longToken.access_token) {
      return redirectToApp(res, 'instagram=error')
    }

    const profile = await getInstagramProfile(longToken.access_token)
    writeSessionCookie(res, {
      accessToken: longToken.access_token,
      expiresAt: Math.floor(Date.now() / 1000) + Number(longToken.expires_in || 60 * 24 * 60 * 60),
      profile,
    })
    return redirectToApp(res, 'instagram=connected')
  } catch {
    clearStateCookie(res)
    return redirectToApp(res, 'instagram=error')
  }
}
