import { randomBytes } from 'node:crypto'
import { instagramConfig, sendMethodNotAllowed, setStateCookie } from '../../server/instagram.js'

export default function handler(req, res) {
  if (req.method !== 'GET') return sendMethodNotAllowed(res, ['GET'])

  try {
    const { appId, redirectUri } = instagramConfig()
    const state = randomBytes(32).toString('base64url')
    setStateCookie(res, state)

    const url = new URL('https://www.instagram.com/oauth/authorize')
    url.searchParams.set('client_id', appId)
    url.searchParams.set('redirect_uri', redirectUri)
    url.searchParams.set('response_type', 'code')
    url.searchParams.set(
      'scope',
      [
        'instagram_business_basic',
        'instagram_business_content_publish',
        'instagram_business_manage_comments',
        'instagram_business_manage_insights',
        'instagram_business_manage_messages',
      ].join(',')
    )
    url.searchParams.set('state', state)
    res.writeHead(302, { Location: url.toString(), 'Cache-Control': 'no-store' })
    res.end()
  } catch {
    res.status(503).send('Instagram connection is not configured for this deployment.')
  }
}
