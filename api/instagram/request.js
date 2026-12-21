import {
  getInstagramSession,
  requireSameOrigin,
  sendJson,
  sendMethodNotAllowed,
} from '../../server/instagram.js'

const GRAPH_API = 'https://graph.instagram.com'
const READ_PATHS = new Set([
  'me',
  'me/media',
  'me/insights',
  'me/conversations',
  'me/messages',
])
const WRITE_PATHS = new Set([
  'me/media',
  'me/media_publish',
  'me/messages',
])
const GET_ID_PATH = /^[A-Za-z0-9._-]+\/(?:comments|insights)$/
const POST_ID_PATH = /^[A-Za-z0-9._-]+\/(?:replies|media|media_publish)$/

function allowedPath(path, method) {
  if (typeof path !== 'string') return false
  const normalized = path.replace(/^\/+/, '')
  if (normalized.includes('..') || normalized.includes('?') || normalized.includes('#')) return false
  const paths = method === 'GET' ? READ_PATHS : WRITE_PATHS
  const idPath = method === 'GET' ? GET_ID_PATH : POST_ID_PATH
  return paths.has(normalized) || idPath.test(normalized)
}

function serializeParams(params) {
  const result = new URLSearchParams()
  for (const [key, value] of Object.entries(params || {})) {
    if (key === 'access_token' || key === 'appsecret_proof' || value === undefined || value === null) continue
    result.set(key, typeof value === 'string' ? value : typeof value === 'object' ? JSON.stringify(value) : String(value))
  }
  return result
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return sendMethodNotAllowed(res, ['POST'])

  try {
    requireSameOrigin(req)
    const session = await getInstagramSession(req, res)
    if (!session) return sendJson(res, 401, { error: 'Connect Instagram again to continue' })

    const { path, params = {}, httpMethod = 'GET' } = req.body || {}
    if (!['GET', 'POST'].includes(httpMethod) || !allowedPath(path, httpMethod)) {
      return sendJson(res, 400, { error: 'Unsupported Instagram API operation' })
    }
    if (!params || typeof params !== 'object' || Array.isArray(params)) {
      return sendJson(res, 400, { error: 'Invalid request parameters' })
    }

    const normalizedPath = path.replace(/^\/+/, '')
    const url = new URL(`${GRAPH_API}/${normalizedPath}`)
    const serialized = serializeParams(params)
    const options = {
      method: httpMethod,
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        ...(httpMethod === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
      },
      cache: 'no-store',
    }
    if (httpMethod === 'GET') {
      serialized.forEach((value, key) => url.searchParams.set(key, value))
    } else {
      options.body = serialized
    }

    const response = await fetch(url, options)
    const data = await response.json().catch(() => ({}))
    if (!response.ok || data.error) {
      return sendJson(res, response.status >= 400 && response.status < 500 ? response.status : 502, {
        error: data.error?.message || 'Instagram API request failed',
      })
    }
    return sendJson(res, 200, { data })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    const status = message === 'Request origin is not allowed' ? 403 : 500
    return sendJson(res, status, { error: status === 403 ? message : 'Instagram request failed' })
  }
}
