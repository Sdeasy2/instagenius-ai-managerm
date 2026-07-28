import { createFileRoute } from '@tanstack/react-router'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useInstagram } from '@/hooks/useInstagram'
import { useAuth } from '@/hooks/useAuth'
import { blink } from '@/blink/client'
import { useEffect, useState, useCallback } from 'react'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MessageCircle,
  Sparkles,
  Send,
  RefreshCw,
  Loader2,
  CheckCircle2,
  User,
  Camera,
  Zap,
  Clock,
} from 'lucide-react'

function EngagementPage() {
  const { user } = useAuth()
  const {
    connected,
    loading,
    comments,
    repliesSent,
    fetchComments,
    generateReply,
    replyToComment,
  } = useInstagram()

  const [fetched, setFetched] = useState(false)
  const [replies, setReplies] = useState<Record<string, string>>({})
  const [generating, setGenerating] = useState<Record<string, boolean>>({})
  const [sending, setSending] = useState<Record<string, boolean>>({})
  const [sent, setSent] = useState<Record<string, boolean>>({})
  const [history, setHistory] = useState<Array<{ id: string; username: string; comment: string; reply: string }>>([])

  useEffect(() => {
    if (connected && !fetched) {
      setFetched(true)
      fetchComments().catch(() => {})
    }
  }, [connected, fetched, fetchComments])

  const handleGenerate = useCallback(async (commentId: string, text: string, username: string) => {
    setGenerating((p) => ({ ...p, [commentId]: true }))
    try {
      const reply = await generateReply(text, username)
      setReplies((p) => ({ ...p, [commentId]: reply }))
    } catch {
      toast.error('Failed to generate reply')
    } finally {
      setGenerating((p) => ({ ...p, [commentId]: false }))
    }
  }, [generateReply])

  const handleReply = useCallback(async (mediaId: string, commentId: string, replyText: string, commentText: string, username: string) => {
    setSending((p) => ({ ...p, [commentId]: true }))
    const ok = await replyToComment(mediaId, commentId, replyText)
    if (ok) {
      setSent((p) => ({ ...p, [commentId]: true }))
      setHistory((p) => [{ id: commentId, username, comment: commentText, reply: replyText }, ...p])
      toast.success(`Replied to @${username}`)
    } else {
      toast.error('Failed to send reply')
    }
    setSending((p) => ({ ...p, [commentId]: false }))
  }, [replyToComment])

  const handleBatchGenerate = useCallback(async () => {
    const unreplied = comments.filter((c) => !sent[c.id] && !generating[c.id])
    if (unreplied.length === 0) {
      toast('No unreplied comments')
      return
    }
    toast.loading(`Generating replies for ${unreplied.length} comments...`, { id: 'batch-gen' })
    const newReplies: Record<string, string> = {}
    for (const c of unreplied) {
      setGenerating((p) => ({ ...p, [c.id]: true }))
      const r = await generateReply(c.text, c.username)
      newReplies[c.id] = r
      setGenerating((p) => ({ ...p, [c.id]: false }))
    }
    if (Object.keys(newReplies).length > 0) {
      setReplies((p) => ({ ...p, ...newReplies }))
    }
    toast.success(`${Object.keys(newReplies).length} replies generated!`, { id: 'batch-gen' })
  }, [comments, sent, generating, generateReply])

  const handleBatchSend = useCallback(async () => {
    const ready = comments.filter((c) => replies[c.id] && !sent[c.id])
    if (ready.length === 0) {
      toast.error('No replies ready to send')
      return
    }
    toast.loading(`Sending ${ready.length} replies...`, { id: 'batch-send' })
    let sentCount = 0
    for (const c of ready) {
      setSending((p) => ({ ...p, [c.id]: true }))
      const ok = await replyToComment(c.mediaId, c.id, replies[c.id])
      if (ok) {
        setSent((p) => ({ ...p, [c.id]: true }))
        setHistory((p) => [{ id: c.id, username: c.username, comment: c.text, reply: replies[c.id] }, ...p])
        sentCount++
      }
      setSending((p) => ({ ...p, [c.id]: false }))
    }
    toast.success(`${sentCount} replies sent!`, { id: 'batch-send' })
  }, [comments, replies, sent, replyToComment])

  if (!connected) {
    return (
      <div className="space-y-8 max-w-6xl">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Engagement</h1>
          <p className="text-muted-foreground mt-1">Connect Instagram to start managing comments.</p>
        </div>
        <Card className="shadow-sm border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Camera className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground text-sm">Instagram not connected</p>
            <p className="text-muted-foreground/60 text-xs mt-1">
              Connect your account in project settings to unlock engagement features.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const unrepliedCount = comments.filter((c) => !sent[c.id]).length

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Engagement</h1>
          <p className="text-muted-foreground mt-1">
            AI-powered auto-replies for your Instagram comments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => { setFetched(false); fetchComments().catch(() => {}); }}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          {repliesSent > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-500 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {repliesSent} sent
            </span>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Comments Fetched', value: String(comments.length), icon: MessageCircle, color: 'text-primary' },
          { label: 'Awaiting Reply', value: String(unrepliedCount), icon: Clock, color: 'text-amber-500' },
          { label: 'Replies Sent', value: String(repliesSent), icon: CheckCircle2, color: 'text-emerald-500' },
        ].map((stat, i) => (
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
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Batch Actions */}
      {comments.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 p-4 rounded-xl bg-accent/50 border border-border"
        >
          <Zap className="h-5 w-5 text-amber-500" />
          <div className="flex-1">
            <p className="text-sm font-medium">AI Batch Processing</p>
            <p className="text-xs text-muted-foreground">Generate AI replies then review & send them all at once.</p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleBatchGenerate}
              disabled={unrepliedCount === 0 || Object.values(generating).some(Boolean)}
              className="gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Generate All ({unrepliedCount})
            </Button>
            <Button
              size="sm"
              onClick={handleBatchSend}
              disabled={!comments.some((c) => replies[c.id] && !sent[c.id]) || Object.values(sending).some(Boolean)}
              className="gap-1.5"
            >
              <Send className="h-3.5 w-3.5" />
              Send All
            </Button>
          </div>
        </motion.div>
      )}

      {/* Comments List */}
      {loading && comments.length === 0 ? (
        <Card className="shadow-sm">
          <CardContent className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : comments.length === 0 ? (
        <Card className="shadow-sm border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <MessageCircle className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground text-sm">No recent comments found</p>
            <p className="text-muted-foreground/60 text-xs mt-1">
              Click "Refresh" to fetch the latest comments from your Instagram posts.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {comments.map((comment, i) => {
            const isSent = sent[comment.id]
            const isGenerating = generating[comment.id]
            const isSending = sending[comment.id]
            const replyText = replies[comment.id]

            return (
              <motion.div
                key={comment.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.3 }}
              >
                <Card className={`shadow-sm transition-colors ${isSent ? 'border-emerald-500/30 bg-emerald-500/[0.02]' : ''}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      {/* Avatar placeholder */}
                      <div className="flex items-center justify-center h-8 w-8 rounded-full bg-gradient-to-br from-rose-500 to-orange-500 text-primary-foreground text-xs font-semibold shrink-0 mt-0.5">
                        {comment.username[0]?.toUpperCase() || 'U'}
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        {/* Original comment */}
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold">@{comment.username}</span>
                            <span className="text-[10px] text-muted-foreground">
                              {comment.timestamp ? new Date(comment.timestamp).toLocaleDateString() : ''}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground mt-0.5">{comment.text}</p>
                        </div>

                        {/* AI Reply section */}
                        {isSent ? (
                          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-emerald-500/5 border border-emerald-500/15">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 mt-0.5 shrink-0" />
                            <div>
                              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Reply sent</p>
                              <p className="text-xs text-muted-foreground mt-0.5">{replyText}</p>
                            </div>
                          </div>
                        ) : replyText ? (
                          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-accent border border-border">
                            <Sparkles className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-muted-foreground mb-1">AI suggested reply:</p>
                              <p className="text-sm">{replyText}</p>
                            </div>
                          </div>
                        ) : null}

                        {/* Action buttons */}
                        <div className="flex items-center gap-2">
                          {!isSent && !replyText && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isGenerating}
                              onClick={() => handleGenerate(comment.id, comment.text, comment.username)}
                              className="gap-1.5 h-7 text-xs"
                            >
                              {isGenerating ? (
                                <><Loader2 className="h-3 w-3 animate-spin" /> Generating...</>
                              ) : (
                                <><Sparkles className="h-3 w-3" /> Generate Reply</>
                              )}
                            </Button>
                          )}
                          {!isSent && replyText && (
                            <>
                              <Button
                                size="sm"
                                disabled={isSending}
                                onClick={() => handleReply(comment.mediaId, comment.id, replyText, comment.text, comment.username)}
                                className="gap-1.5 h-7 text-xs"
                              >
                                {isSending ? (
                                  <><Loader2 className="h-3 w-3 animate-spin" /> Sending...</>
                                ) : (
                                  <><Send className="h-3 w-3" /> Send Reply</>
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setReplies((p) => { const n = { ...p }; delete n[comment.id]; return n })}
                                className="h-7 text-xs"
                              >
                                Dismiss
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Reply History
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {history.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-accent/50 transition-colors">
                    <div className="flex items-center justify-center h-6 w-6 rounded-full bg-gradient-to-br from-rose-500 to-orange-500 text-primary-foreground text-[10px] font-semibold shrink-0 mt-0.5">
                      {item.username[0]?.toUpperCase() || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium">@{item.username}</p>
                      <p className="text-xs text-muted-foreground line-clamp-1">"{item.comment}"</p>
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">→ {item.reply}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  )
}

export const Route = createFileRoute('/_app/engagement')({
  head: () => ({ meta: [{ title: 'Engagement · InstaGenius' }] }),
  component: EngagementPage,
})
