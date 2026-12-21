import { useState, useCallback, useEffect, useRef } from 'react'
import { blink } from '@/blink/client'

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

const INSTAGRAM_PROVIDER = 'composio_instagram' as any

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
      const status = await blink.connectors.status(INSTAGRAM_PROVIDER)
      const isConnected = status.data.connected
      setConnected(isConnected)
      return isConnected
    } catch {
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
      const res = await blink.connectors.execute(INSTAGRAM_PROVIDER, {
        method: '/me',
        params: { fields: 'id,username,account_type,media_count,followers_count,follows_count,biography,profile_picture_url,website,name' },
        http_method: 'GET',
      })
      const data = res.data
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
      const res = await blink.connectors.execute(INSTAGRAM_PROVIDER, {
        method: '/me/media',
        params: {
          fields: 'id,caption,media_type,media_url,permalink,timestamp,like_count,comments_count',
          limit: '20',
        },
        http_method: 'GET',
      })
      const list = Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data) ? res.data : []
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
      const res = await blink.connectors.execute(INSTAGRAM_PROVIDER, {
        method: '/me/insights',
        params: {
          metric: 'impressions,reach,profile_views,accounts_engaged',
          period: 'day',
        },
        http_method: 'GET',
      })
      const d = res.data?.data || []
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
    const mediaRes = await blink.connectors.execute(INSTAGRAM_PROVIDER, {
      method: '/me/media',
      params: { fields: 'id', limit: '20' },
      http_method: 'GET',
    })
    const mediaList = Array.isArray(mediaRes.data?.data)
      ? mediaRes.data.data
      : Array.isArray(mediaRes.data)
        ? mediaRes.data
        : []

    const comments = await Promise.all(mediaList.map(async (media: { id: string }) => {
      const res = await blink.connectors.execute(INSTAGRAM_PROVIDER, {
        method: `/${media.id}/comments`,
        params: { fields: 'id,text,username,timestamp', limit: '50' },
        http_method: 'GET',
      })
      const list = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
          ? res.data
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
    await blink.connectors.execute(INSTAGRAM_PROVIDER, {
      method: `/${commentId}/replies`,
      params: { message },
      http_method: 'POST',
    })
  }, [])

  const publishImage = useCallback(async (imageUrl: string, caption: string) => {
    const container = await blink.connectors.execute(INSTAGRAM_PROVIDER, {
      method: '/me/media',
      params: { image_url: imageUrl, caption },
      http_method: 'POST',
    })
    const creationId = container.data?.id || container.data?.data?.id
    if (!creationId) throw new Error('Instagram did not return a media container')

    return blink.connectors.execute(INSTAGRAM_PROVIDER, {
      method: '/me/media_publish',
      params: { creation_id: creationId },
      http_method: 'POST',
    })
  }, [])

  const fetchConversations = useCallback(async (): Promise<InstagramConversation[]> => {
    const res = await blink.connectors.execute(INSTAGRAM_PROVIDER, {
      method: '/me/conversations',
      params: {
        platform: 'instagram',
        fields: 'id,participants,messages',
      },
      http_method: 'GET',
    })
    const list = Array.isArray(res.data?.data)
      ? res.data.data
      : Array.isArray(res.data)
        ? res.data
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
    await blink.connectors.execute(INSTAGRAM_PROVIDER, {
      method: '/me/messages',
      params: {
        recipient: { id: recipientId },
        message: { text: message },
      },
      http_method: 'POST',
    })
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
