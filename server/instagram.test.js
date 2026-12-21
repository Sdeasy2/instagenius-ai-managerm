import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getInstagramSession, writeSessionCookie } from './instagram.js'

function responseStub() {
  const headers = new Map()
  return {
    getHeader: (name) => headers.get(name),
    setHeader: (name, value) => headers.set(name, value),
    getSetCookie: () => headers.get('Set-Cookie'),
    getCookie: () => {
      const value = headers.get('Set-Cookie')
      return (Array.isArray(value) ? value.join('; ') : value)?.match(/(?:__Host-)?ig_session=([^;]+)/)?.[1]
    },
  }
}

describe('Instagram session cookie', () => {
  beforeEach(() => {
    vi.stubEnv('APP_URL', 'https://instagenius.vercel.app')
    vi.stubEnv('INSTAGRAM_APP_ID', 'test-app')
    vi.stubEnv('INSTAGRAM_APP_SECRET', 'test-secret')
    vi.stubEnv('INSTAGRAM_REDIRECT_URI', 'https://instagenius.vercel.app/api/instagram/callback')
    vi.stubEnv('INSTAGRAM_SESSION_SECRET', 'a sufficiently long test-only session secret')
    vi.stubEnv('NODE_ENV', 'test')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('encrypts the token and restores a valid session', async () => {
    const res = responseStub()
    const session = {
      accessToken: 'IG_TEST_ACCESS_TOKEN',
      expiresAt: Math.floor(Date.now() / 1000) + 20 * 24 * 60 * 60,
      profile: { username: 'test-account' },
    }

    writeSessionCookie(res, session)

    const cookie = res.getCookie()
    expect(cookie).toBeTruthy()
    expect(cookie).not.toContain(session.accessToken)
    await expect(getInstagramSession({ headers: { cookie: `ig_session=${cookie}` } }, responseStub()))
      .resolves.toEqual(session)
  })

  it('rejects a tampered session cookie', async () => {
    const res = responseStub()
    writeSessionCookie(res, {
      accessToken: 'IG_TEST_ACCESS_TOKEN',
      expiresAt: Math.floor(Date.now() / 1000) + 20 * 24 * 60 * 60,
      profile: { username: 'test-account' },
    })
    const cookie = res.getCookie()
    const tampered = `${cookie.slice(0, -1)}${cookie.endsWith('A') ? 'B' : 'A'}`

    await expect(getInstagramSession({ headers: { cookie: `ig_session=${tampered}` } }, responseStub()))
      .resolves.toBeNull()
  })

  it('sets a host-only secure cookie in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const res = responseStub()
    writeSessionCookie(res, {
      accessToken: 'IG_TEST_ACCESS_TOKEN',
      expiresAt: Math.floor(Date.now() / 1000) + 20 * 24 * 60 * 60,
      profile: { username: 'test-account' },
    })

    const cookie = res.getSetCookie()[0]
    expect(cookie).toContain('__Host-ig_session=')
    expect(cookie).toContain('Path=/')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('Secure')
    expect(cookie).toContain('SameSite=Lax')
    expect(cookie).not.toContain('Domain=')
  })
})
