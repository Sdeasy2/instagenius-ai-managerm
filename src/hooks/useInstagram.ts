import { useState, useCallback, useEffect, useRef } from 'react'

export interface InstagramProfile {
  username: string
  fullName: string
  bio: string
  followersCount: number
  followingCount: number
  mediaCount: number
  profilePictureUrl: string
  website: string
}

export interface InstagramMedia {
  id: string
  caption: string
  mediaType: string
  mediaUrl: string
  permalink: string
  timestamp: string
  likeCount: number
  commentsCount: number
}

export interface InstagramInsights {
  followerCount: number
  reach: number
  impressions: number
  engagementRate: number
  profileViews: number
}

export interface InstagramComment {
  id: string
  text: string
  username: string
  timestamp: string
  mediaId: string
}

export interface InstagramConversation {
  id: string
  recipientId: string
  name: string
  lastMessage: string
}

async function instagramRequest<T = Record<string, unknown>>(
  path: string,
  params: Record<string, unknown> = {},
  httpMethod: 'GET' | 'POST' = 'GET'
): Promise<T> {
  const response = await fetch('/api/instagram/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path, params, httpMethod }),
  })
  const result = await response.json()
  if (!response.ok) {
    throw new Error(result.error || 'Instagram request failed')
  }
  return result.data as T
}

export function useInstagram() {
  const [connected, setConnected] = useState<boolean | null>(null)
  const [profile, setProfile] = useState<InstagramProfile | null>(null)
  const [recentMedia, setRecentMedia] = useState<InstagramMedia[]>([])
  const [insights, setInsights] = useState<InstagramInsights | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Auto-check Instagram connection on mount
  const checkConnection = useCallback(async () => {
    try {
      const response = await fetch('/api/instagram/status', { cache: 'no-store' })
      const status = await response.json()
      if (!response.ok) throw new Error(status.error || 'Could not check Instagram connection')
      const isConnected = Boolean(status.connected)
      setConnected(isConnected)
      if (isConnected && status.profile) {
        setProfile({
          username: status.profile.username || '',
          fullName: status.profile.name || '',
          bio: status.profile.biography || '',
          followersCount: status.profile.followers_count || 0,
          followingCount: status.profile.follows_count || 0,
          mediaCount: status.profile.media_count || 0,
          profilePictureUrl: status.profile.profile_picture_url || '',
          website: status.profile.website || '',
        })
      }
      return isConnected
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not check Instagram connection')
      setConnected(false)
      return false
    }
  }, [])

  // Run on mount
  const didCheck = useRef(false)
  useEffect(() => {
    if (!didCheck.current) {
      didCheck.current = true
      checkConnection()
    }
  }, [checkConnection])

  const fetchProfile = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await instagramRequest<{
        username?: string
        name?: string
        biography?: string
        followers_count?: number
        follows_count?: number
        media_count?: number
        profile_picture_url?: string
        website?: string
      }>('/me', { fields: 'user_id,username,account_type,media_count' })
      setProfile({
        username: data.username || '',
        fullName: data.name || '',
        bio: data.biography || '',
        followersCount: data.followers_count || 0,
        followingCount: data.follows_count || 0,
        mediaCount: data.media_count || 0,
        profilePictureUrl: data.profile_picture_url || '',
        website: data.website || '',
      })
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch profile')
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchRecentMedia = useCallback(async () => {
    try {
      const data = await instagramRequest<{ data?: any[] } | any[]>('/me/media', {
        fields: 'id,caption,media_type,media_url,permalink,timestamp,like_count,comments_count',
        limit: '20',
      })
      const list = Array.isArray((data as { data?: any[] }).data)
        ? (data as { data: any[] }).data
        : Array.isArray(data)
          ? data
          : []
      setRecentMedia(
        list.map((m: any) => ({
          id: m.id,
          caption: m.caption || '',
          mediaType: m.media_type || 'IMAGE',
          mediaUrl: m.media_url || '',
          permalink: m.permalink || '',
          timestamp: m.timestamp || '',
          likeCount: m.like_count || 0,
          commentsCount: m.comments_count || 0,
        }))
      )
    } catch {
      // silent — recent media is optional
    }
  }, [])

  const fetchInsights = useCallback(async () => {
    try {
      const res = await instagramRequest<{ data?: any[] }>('/me/insights', {
        metric: 'impressions,reach,profile_views,accounts_engaged',
        period: 'day',
      })
      const d = res.data || []
      const getVal = (name: string) => {
        const m = d.find((x: any) => x.name === name)
        return m?.values?.[0]?.value || 0
      }
      setInsights({
        followerCount: profile?.followersCount || 0,
        reach: getVal('reach'),
        impressions: getVal('impressions'),
        engagementRate: 0,
        profileViews: getVal('profile_views'),
      })
    } catch {
      // insights require business/creator account — optional
    }
  }, [profile])

  const fetchComments = useCallback(async (): Promise<InstagramComment[]> => {
    const mediaRes = await instagramRequest<{ data?: { id: string }[] } | { id: string }[]>('/me/media', {
      fields: 'id',
      limit: '20',
    })
    const mediaList = Array.isArray((mediaRes as { data?: { id: string }[] }).data)
      ? (mediaRes as { data: { id: string }[] }).data
      : Array.isArray(mediaRes)
        ? mediaRes
        : []

    const comments = await Promise.all(mediaList.map(async (media: { id: string }) => {
      const res = await instagramRequest<{ data?: any[] } | any[]>(`/${media.id}/comments`, {
        fields: 'id,text,username,timestamp',
        limit: '50',
      })
      const list = Array.isArray((res as { data?: any[] }).data)
        ? (res as { data: any[] }).data
        : Array.isArray(res)
          ? res
          : []
      return list.map((comment: any) => ({
        id: String(comment.id),
        text: String(comment.text || ''),
        username: String(comment.username || ''),
        timestamp: String(comment.timestamp || ''),
        mediaId: media.id,
      }))
    }))

    return comments.flat().sort((a, b) => b.timestamp.localeCompare(a.timestamp))
  }, [])

  const replyToComment = useCallback(async (commentId: string, message: string) => {
    await instagramRequest(`/${commentId}/replies`, { message }, 'POST')
  }, [])

  const publishImage = useCallback(async (imageUrl: string, caption: string) => {
    const container = await instagramRequest<{ id?: string; data?: { id?: string } }>(
      '/me/media',
      { image_url: imageUrl, caption },
      'POST'
    )
    const creationId = container.id || container.data?.id
    if (!creationId) throw new Error('Instagram did not return a media container')

    return instagramRequest('/me/media_publish', { creation_id: creationId }, 'POST')
  }, [])

  const fetchConversations = useCallback(async (): Promise<InstagramConversation[]> => {
    const res = await instagramRequest<{ data?: any[] } | any[]>('/me/conversations', {
      platform: 'instagram',
      fields: 'id,participants,messages',
    })
    const list = Array.isArray((res as { data?: any[] }).data)
      ? (res as { data: any[] }).data
      : Array.isArray(res)
        ? res
        : []

    return list.map((conversation: any) => {
      const participants = Array.isArray(conversation.participants?.data)
        ? conversation.participants.data
        : []
      const messages = Array.isArray(conversation.messages?.data)
        ? conversation.messages.data
        : []
      const lastMessage = messages[0]?.message || ''
      return {
        id: String(conversation.id),
        recipientId: String(participants[0]?.id || conversation.id),
        name: participants.map((participant: any) => participant.username || participant.name).filter(Boolean).join(', ') || 'Instagram user',
        lastMessage: String(lastMessage),
      }
    })
  }, [])

  const sendDirectMessage = useCallback(async (recipientId: string, message: string) => {
    await instagramRequest('/me/messages', {
      recipient: { id: recipientId },
      message: { text: message },
    }, 'POST')
  }, [])

  return {
    connected,
    profile,
    recentMedia,
    insights,
    loading,
    error,
    checkConnection,
    fetchProfile,
    fetchRecentMedia,
    fetchInsights,
    fetchComments,
    replyToComment,
    publishImage,
    fetchConversations,
    sendDirectMessage,
  }
}
