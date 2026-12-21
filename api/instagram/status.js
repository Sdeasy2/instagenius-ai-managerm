import {
  getInstagramSession,
  getInstagramProfile,
  isInstagramConfigured,
  sendJson,
  sendMethodNotAllowed,
} from '../../server/instagram.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') return sendMethodNotAllowed(res, ['GET'])
  if (!isInstagramConfigured()) {
    return sendJson(res, 200, { configured: false, connected: false })
  }

  try {
    const session = await getInstagramSession(req, res)
    if (!session) return sendJson(res, 200, { configured: true, connected: false })
    const profile = await getInstagramProfile(session.accessToken)
    return sendJson(res, 200, { configured: true, connected: true, profile })
  } catch {
    return sendJson(res, 200, { configured: true, connected: false })
  }
}
