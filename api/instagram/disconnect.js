import {
  clearSessionCookie,
  requireSameOrigin,
  sendJson,
  sendMethodNotAllowed,
} from '../../server/instagram.js'

export default function handler(req, res) {
  if (req.method !== 'POST') return sendMethodNotAllowed(res, ['POST'])

  try {
    requireSameOrigin(req)
    clearSessionCookie(res)
    return sendJson(res, 200, { disconnected: true })
  } catch {
    return sendJson(res, 403, { error: 'Request origin is not allowed' })
  }
}
