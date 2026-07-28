import { createFileRoute } from '@tanstack/react-router'
import { Sparkles, TrendingUp, Users, Eye, ArrowUpRight, ArrowDownRight, Loader2, ExternalLink, Camera } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { motion } from 'framer-motion'
import { useInstagram } from '@/hooks/useInstagram'
import { useEffect } from 'react'

const FALLBACK_STATS = [
  { label: 'Followers', value: '12.8K', change: '+2.4%', up: true, icon: Users },
  { label: 'Impressions', value: '48.2K', change: '+12.1%', up: true, icon: Eye },
  { label: 'Engagement Rate', value: '4.8%', change: '-0.3%', up: false, icon: TrendingUp },
  { label: 'Posts This Month', value: '14', change: '+3', up: true, icon: Sparkles },
]

const FALLBACK_POSTS = [
  { id: '1', caption: 'Morning coffee vibes ☕️ Embracing the slow moments...', status: 'published', likes: 342, comments: 28, image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400&h=400&fit=crop' },
  { id: '2', caption: 'Golden hour at the office. Building the future one line at a time.', status: 'published', likes: 891, comments: 64, image: 'https://images.unsplash.com/photo-1495954222046-2c427ecb546d?w=400&h=400&fit=crop' },
  { id: '3', caption: 'New product launch coming next week! Stay tuned 🔥', status: 'scheduled', likes: 0, comments: 0, image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=400&fit=crop' },
]

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

export const Route = createFileRoute('/_app/dashboard')({
  head: () => ({ meta: [{ title: 'Dashboard · InstaGenius' }] }),
  component: DashboardPage,
})

function DashboardPage() {
  const { connected, profile, recentMedia, loading, fetchProfile, fetchRecentMedia } = useInstagram()

  useEffect(() => {
    if (connected) {
      fetchProfile()
      fetchRecentMedia()
    }
  }, [connected, fetchProfile, fetchRecentMedia])

  const showReal = connected && profile

  const stats = showReal
    ? [
        { label: 'Followers', value: formatCount(profile!.followersCount), change: 'Live', up: true, icon: Users },
        { label: 'Following', value: formatCount(profile!.followingCount), change: 'Live', up: true, icon: Eye },
        { label: 'Posts', value: formatCount(profile!.mediaCount), change: 'Live', up: true, icon: TrendingUp },
        { label: 'Media', value: formatCount(profile!.mediaCount), change: 'Total', up: true, icon: Sparkles },
      ]
    : FALLBACK_STATS

  const posts = recentMedia.length > 0
    ? recentMedia.slice(0, 10).map((m) => ({
        id: m.id,
        caption: m.caption || 'No caption',
        status: 'published',
        likes: m.likeCount,
        comments: m.commentsCount,
        image: m.mediaUrl,
        permalink: m.permalink,
      }))
    : FALLBACK_POSTS

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            {showReal
              ? `@${profile!.username} — ${profile!.bio.slice(0, 80)}${profile!.bio.length > 80 ? '…' : ''}`
              : 'Your Instagram performance at a glance.'}
          </p>
        </div>
        {showReal && profile!.profilePictureUrl && (
          <img
            src={profile!.profilePictureUrl}
            alt={profile!.username}
            className="h-12 w-12 rounded-full border-2 border-border shrink-0"
          />
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.4 }}
          >
            <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.label}
                </CardTitle>
                <stat.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {loading ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /> : stat.value}
                </div>
                <p className={stat.up ? 'text-emerald-500' : 'text-red-500'}>
                  <span className="inline-flex items-center gap-0.5 text-xs font-medium">
                    {stat.up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                    {stat.change}
                  </span>
                </p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Recent Posts */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">
            {showReal ? 'Recent Instagram Posts' : 'Recent Posts'}
          </h2>
          {!connected && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Camera className="h-3 w-3" />
              Connect Instagram for real data
            </span>
          )}
        </div>
        <div className="space-y-3">
          {posts.map((post, i) => (
            <motion.div
              key={post.id}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 + 0.3, duration: 0.4 }}
            >
              <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
                <CardContent className="flex items-center gap-4 p-4">
                  <img
                    src={post.image}
                    alt=""
                    className="h-14 w-14 rounded-lg object-cover shrink-0 bg-muted"
                    loading="lazy"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">{post.caption}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span className={post.status === 'published' ? 'text-emerald-500 font-medium' : 'text-amber-500 font-medium'}>
                        {post.status === 'published' ? 'Published' : 'Scheduled'}
                      </span>
                      {post.likes > 0 && (
                        <>
                          <span>{post.likes.toLocaleString()} likes</span>
                          <span>{post.comments} comments</span>
                        </>
                      )}
                    </div>
                  </div>
                  {'permalink' in post && (post as any).permalink ? (
                    <a
                      href={(post as any).permalink as string}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg hover:bg-accent"
                    >
                      <ExternalLink className="h-3 w-3" />
                      View
                    </a>
                  ) : (
                    <Button size="sm" variant="ghost" className="text-xs h-7">
                      View
                    </Button>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}