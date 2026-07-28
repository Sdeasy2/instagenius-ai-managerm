import { createFileRoute } from '@tanstack/react-router'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { MessageCircle, Inbox, Heart, AtSign } from 'lucide-react'
import { motion } from 'framer-motion'

export const Route = createFileRoute('/_app/engagement')({
  head: () => ({ meta: [{ title: 'Engagement · InstaGenius' }] }),
  component: EngagementPage,
})

function EngagementPage() {
  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Engagement</h1>
        <p className="text-muted-foreground mt-1">Manage comments, DMs, and audience interactions.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Unread DMs', value: '12', icon: Inbox, color: 'text-primary' },
          { label: 'New Comments', value: '28', icon: MessageCircle, color: 'text-chart-2' },
          { label: 'New Likes', value: '142', icon: Heart, color: 'text-rose-500' },
          { label: 'Mentions', value: '8', icon: AtSign, color: 'text-chart-3' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.4 }}
          >
            <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
      >
        <Card className="shadow-sm border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Inbox className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground text-sm">Engagement features coming soon</p>
            <p className="text-muted-foreground/60 text-xs mt-1">
              AI-powered auto-replies, comment moderation, and DM assistant are on the way.
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
