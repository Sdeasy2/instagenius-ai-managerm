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
  }
}
