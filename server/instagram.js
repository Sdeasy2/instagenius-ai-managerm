import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'

const STATE_COOKIE = 'ig_oauth_state'
const SESSION_COOKIE = 'ig_session'
const GRAPH_API = 'https://graph.instagram.com'
const SESSION_LIFETIME = 60 * 24 * 60 * 60

export function appUrl() {
  const value = process.env.APP_URL
  if (!value) throw new Error('Instagram OAuth is not configured')
  const url = new URL(value)
  if (url.pathname !== '/' || url.search || url.hash) {
    throw new Error('APP_URL must contain only the application origin')
  }
  if (process.env.NODE_ENV === 'production' && url.protocol !== 'https:') {
    throw new Error('APP_URL must use HTTPS in production')
  }
  return url.origin
}

export function instagramConfig() {
  const appId = process.env.INSTAGRAM_APP_ID
  const appSecret = process.env.INSTAGRAM_APP_SECRET
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI
  const sessionSecret = process.env.INSTAGRAM_SESSION_SECRET
  const origin = appUrl()

  if (!appId || !appSecret || !redirectUri || !sessionSecret || sessionSecret.length < 32) {
    throw new Error('Instagram OAuth is not configured')
  }
  if (redirectUri !== `${origin}/api/instagram/callback`) {
    throw new Error('Instagram redirect URL does not match APP_URL')
  }

  return { appId, appSecret, redirectUri, sessionSecret, origin }
}

export function isInstagramConfigured() {
  try {
    instagramConfig()
    return true
  } catch {
    return false
  }
}

function cookieName(name) {
  return process.env.NODE_ENV === 'production' ? `__Host-${name}` : name
}

function cookieOptions(maxAge) {
  return [
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
    ...(process.env.NODE_ENV === 'production' ? ['Secure'] : []),
  ].join('; ')
}

function appendCookie(res, name, value, maxAge) {
  const current = res.getHeader('Set-Cookie')
  const cookies = current ? (Array.isArray(current) ? current : [current]) : []
  cookies.push(`${cookieName(name)}=${value}; ${cookieOptions(maxAge)}`)
  res.setHeader('Set-Cookie', cookies)
}

export function setStateCookie(res, value, maxAge = 600) {
  appendCookie(res, STATE_COOKIE, value, maxAge)
}

export function clearStateCookie(res) {
  appendCookie(res, STATE_COOKIE, '', 0)
}

function readCookie(req, name) {
  const cookieHeader = req.headers.cookie || ''
  const prefix = `${cookieName(name)}=`
  const item = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(prefix))
  return item ? item.slice(prefix.length) : null
}

function encryptionKey(secret) {
  return createHash('sha256').update(secret).digest()
}

export function writeSessionCookie(res, session) {
  const { sessionSecret } = instagramConfig()
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(sessionSecret), iv)
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(session), 'utf8'),
    cipher.final(),
  ])
  const value = [
    iv.toString('base64url'),
    cipher.getAuthTag().toString('base64url'),
    encrypted.toString('base64url'),
  ].join('.')
  const maxAge = Math.max(0, Math.min(SESSION_LIFETIME, session.expiresAt - Math.floor(Date.now() / 1000)))
  appendCookie(res, SESSION_COOKIE, value, maxAge)
}

export function clearSessionCookie(res) {
  appendCookie(res, SESSION_COOKIE, '', 0)
}

function readSession(req) {
  const value = readCookie(req, SESSION_COOKIE)
  if (!value) return null

  try {
    const [iv, tag, encrypted] = value.split('.')
    if (!iv || !tag || !encrypted) return null
    const { sessionSecret } = instagramConfig()
    const decipher = createDecipheriv('aes-256-gcm', encryptionKey(sessionSecret), Buffer.from(iv, 'base64url'))
    decipher.setAuthTag(Buffer.from(tag, 'base64url'))
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(encrypted, 'base64url')),
      decipher.final(),
    ]).toString('utf8')
    const session = JSON.parse(plaintext)
    if (!session.accessToken || !session.expiresAt || session.expiresAt <= Math.floor(Date.now() / 1000)) {
      return null
    }
    return session
  } catch {
    return null
  }
}

async function graphRequest(url) {
  const response = await fetch(url, { cache: 'no-store' })
  const data = await response.json().catch(() => ({}))
  if (!response.ok || data.error) {
    throw new Error(data.error?.message || 'Instagram API request failed')
  }
  return data
}

export async function getInstagramSession(req, res) {
  const session = readSession(req)
  if (!session) return null

  if (session.expiresAt - Math.floor(Date.now() / 1000) < 7 * 24 * 60 * 60) {
    const url = new URL(`${GRAPH_API}/refresh_access_token`)
    url.searchParams.set('grant_type', 'ig_refresh_token')
    url.searchParams.set('access_token', session.accessToken)
    const refreshed = await graphRequest(url)
    session.accessToken = refreshed.access_token
    session.expiresAt = Math.floor(Date.now() / 1000) + Number(refreshed.expires_in || SESSION_LIFETIME)
    writeSessionCookie(res, session)
  }

  return session
}

export async function getInstagramProfile(accessToken) {
  const url = new URL(`${GRAPH_API}/me`)
  url.searchParams.set('fields', 'user_id,username,account_type,media_count')
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok || data.error) {
    throw new Error(data.error?.message || 'Could not load Instagram profile')
  }
  return data
}

export function requireSameOrigin(req) {
  const { origin } = instagramConfig()
  if (req.headers.origin !== origin) {
    throw new Error('Request origin is not allowed')
  }
}

export function redirectToApp(res, query = '') {
  const destination = `${appUrl()}/dashboard${query ? `?${query}` : ''}`
  res.writeHead(303, { Location: destination, 'Cache-Control': 'no-store' })
  res.end()
}

export function sendJson(res, status, value) {
  res.setHeader('Cache-Control', 'no-store')
  res.status(status).json(value)
}

export function sendMethodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '))
  sendJson(res, 405, { error: 'Method not allowed' })
}
