import { createFileRoute } from '@tanstack/react-router'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { BarChart3, TrendingUp, Activity, Loader2, Camera } from 'lucide-react'
import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { useInstagram } from '@/hooks/useInstagram'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts'

const FALLBACK_FOLLOWER = [
  { day: 'Mon', followers: 1200 }, { day: 'Tue', followers: 1350 },
  { day: 'Wed', followers: 1280 }, { day: 'Thu', followers: 1600 },
  { day: 'Fri', followers: 1890 }, { day: 'Sat', followers: 2100 },
  { day: 'Sun', followers: 2400 },
]
const FALLBACK_ENGAGEMENT = [
  { day: 'Mon', likes: 450, comments: 82, shares: 34 },
  { day: 'Tue', likes: 380, comments: 65, shares: 28 },
  { day: 'Wed', likes: 520, comments: 94, shares: 42 },
  { day: 'Thu', likes: 610, comments: 120, shares: 55 },
  { day: 'Fri', likes: 780, comments: 145, shares: 68 },
  { day: 'Sat', likes: 920, comments: 180, shares: 85 },
  { day: 'Sun', likes: 1050, comments: 210, shares: 102 },
]
const FALLBACK_AUDIENCE = [
  { name: '18-24', value: 35 }, { name: '25-34', value: 42 },
  { name: '35-44', value: 15 }, { name: '45+', value: 8 },
]
const COLORS = ['var(--primary)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)']

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

export const Route = createFileRoute('/_app/analytics')({
  head: () => ({ meta: [{ title: 'Analytics · InstaGenius' }] }),
  component: AnalyticsPage,
})

function AnalyticsPage() {
  const { connected, profile, recentMedia, insights, loading, fetchProfile, fetchRecentMedia, fetchInsights } = useInstagram()

  useEffect(() => {
    if (connected) {
      fetchProfile()
      fetchRecentMedia()
      fetchInsights()
    }
  }, [connected, fetchProfile, fetchRecentMedia, fetchInsights])

  const showReal = connected && profile

  if (!showReal) {
    return (
      <div className="space-y-8 max-w-6xl">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-muted-foreground mt-1">
            Connect your Instagram account to view real performance and audience insights.
          </p>
        </div>
        <Card className="shadow-sm border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Camera className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground text-sm">Live analytics unavailable</p>
            <p className="text-muted-foreground/60 text-xs mt-1">
              No sample metrics are shown because they may be mistaken for account data.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const totalLikes = recentMedia.reduce((sum, m) => sum + (m.likeCount || 0), 0)
  const totalComments = recentMedia.reduce((sum, m) => sum + (m.commentsCount || 0), 0)
  const engRate = totalLikes > 0 && profile ? ((totalLikes / (profile.followersCount || 1)) * 100).toFixed(1) + '%' : '—'

  const kpiCards = showReal
    ? [
        { label: 'Avg. Engagement', value: engRate, icon: TrendingUp, color: 'text-emerald-500' },
        { label: 'Total Reach', value: insights?.reach ? formatCount(insights.reach) : '—', icon: Activity, color: 'text-primary' },
        { label: 'Profile Visits', value: insights?.profileViews ? formatCount(insights.profileViews) : '—', icon: BarChart3, color: 'text-chart-2' },
      ]
    : [
        { label: 'Avg. Engagement', value: '4.8%', icon: TrendingUp, color: 'text-emerald-500' },
        { label: 'Total Reach', value: '48.2K', icon: Activity, color: 'text-primary' },
        { label: 'Profile Visits', value: '3.2K', icon: BarChart3, color: 'text-chart-2' },
      ]

  // Build chart data from real recent media (aggregated by day)
  const chartData = recentMedia.length > 0
    ? recentMedia.map((m) => ({
        day: m.timestamp ? new Date(m.timestamp).toLocaleDateString('en', { weekday: 'short' }) : '—',
        likes: m.likeCount,
        comments: m.commentsCount,
        shares: 0,
      })).slice(0, 7).reverse()
    : FALLBACK_ENGAGEMENT

  const followerChart = FALLBACK_FOLLOWER

  return (
    <div className="space-y-8 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-muted-foreground mt-1">
            {showReal
              ? `Real-time insights for @${profile!.username}`
              : 'Track your Instagram performance and audience insights.'}
          </p>
        </div>
        {!connected && (
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Camera className="h-3 w-3" />
            Connect Instagram for real data
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {kpiCards.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.4 }}
          >
            <Card className="shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {loading ? <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /> : stat.value}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Follower Growth Chart */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
      >
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm font-semibold">
              {showReal ? 'Engagement by Post' : 'Follower Growth'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                {showReal ? (
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '0.625rem', fontSize: '0.75rem' }}
                    />
                    <Bar dataKey="likes" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="comments" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                ) : (
                  <AreaChart data={followerChart}>
                    <defs>
                      <linearGradient id="followerGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '0.625rem', fontSize: '0.75rem' }}
                    />
                    <Area type="monotone" dataKey="followers" stroke="var(--primary)" strokeWidth={2} fill="url(#followerGradient)" />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Secondary charts */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <motion.div
          className="lg:col-span-3"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5 }}
        >
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">
                {showReal ? 'Post Performance' : 'Engagement Breakdown'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="day" stroke="var(--muted-foreground)" fontSize={12} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '0.625rem', fontSize: '0.75rem' }}
                    />
                    <Bar dataKey="likes" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="comments" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          className="lg:col-span-2"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          <Card className="shadow-sm h-full">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">
                {showReal ? 'Media Overview' : 'Audience Age'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {showReal ? (
                <div className="space-y-4 py-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Total Posts</span>
                    <span className="text-lg font-bold">{profile!.mediaCount}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Total Likes</span>
                    <span className="text-lg font-bold">{formatCount(totalLikes)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Total Comments</span>
                    <span className="text-lg font-bold">{formatCount(totalComments)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Followers</span>
                    <span className="text-lg font-bold">{formatCount(profile!.followersCount)}</span>
                  </div>
                </div>
              ) : (
                <>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={FALLBACK_AUDIENCE} innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                          {FALLBACK_AUDIENCE.map((_, i) => (<Cell key={i} fill={COLORS[i % COLORS.length]} />))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: 'var(--card)', border: '1px solid var(--border)', borderRadius: '0.625rem', fontSize: '0.75rem' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap gap-3 justify-center mt-2">
                    {FALLBACK_AUDIENCE.map((item, i) => (
                      <div key={item.name} className="flex items-center gap-1.5 text-xs">
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i] }} />
                        {item.name}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
