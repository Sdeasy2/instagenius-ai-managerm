import { createFileRoute } from '@tanstack/react-router'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Inbox, Loader2, Send, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { blink } from '@/blink/client'
import { useInstagram, type InstagramComment, type InstagramConversation } from '@/hooks/useInstagram'
import { toast } from 'sonner'

export const Route = createFileRoute('/_app/engagement')({
  head: () => ({ meta: [{ title: 'Engagement · InstaGenius' }] }),
  component: EngagementPage,
})

function EngagementPage() {
  const { connected, fetchComments, replyToComment, fetchConversations, sendDirectMessage } = useInstagram()
  const [comments, setComments] = useState<InstagramComment[]>([])
  const [conversations, setConversations] = useState<InstagramConversation[]>([])
  const [dmDrafts, setDmDrafts] = useState<Record<string, string>>({})
  const [sendingDmId, setSendingDmId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'comments' | 'dms'>('comments')
  const [loading, setLoading] = useState(true)
  const [generatingId, setGeneratingId] = useState<string | null>(null)
  const [replyingId, setReplyingId] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!connected) return
    fetchComments()
      .then(setComments)
      .catch((error) => toast.error(error?.message || 'Could not load comments'))
      .finally(() => setLoading(false))
    fetchConversations()
      .then(setConversations)
      .catch(() => setConversations([]))
  }, [connected, fetchComments, fetchConversations])

  const generateReply = async (comment: InstagramComment) => {
    setGeneratingId(comment.id)
    try {
      const { text } = await blink.ai.generateText({
        messages: [
          {
            role: 'system',
            content: 'Write a short, friendly, professional Instagram comment reply. Be warm and concise. Do not mention that it is AI-generated.',
          },
          { role: 'user', content: `Comment from @${comment.username}: ${comment.text}` },
        ],
        maxTokens: 120,
      })
      setDrafts((current) => ({ ...current, [comment.id]: text.trim() }))
    } catch (error: any) {
      toast.error(error?.message || 'Could not generate a reply')
    } finally {
      setGeneratingId(null)
    }
  }

  const sendReply = async (comment: InstagramComment) => {
    const message = drafts[comment.id]?.trim()
    if (!message) return
    setReplyingId(comment.id)
    try {
      await replyToComment(comment.id, message)
      setComments((current) => current.filter((item) => item.id !== comment.id))
      setDrafts((current) => {
        const next = { ...current }
        delete next[comment.id]
        return next
      })
      toast.success('Reply posted')
    } catch (error: any) {
      toast.error(error?.message || 'Could not post the reply')
    } finally {
      setReplyingId(null)
    }
  }

  const sendDm = async (conversation: InstagramConversation) => {
    const message = dmDrafts[conversation.id]?.trim()
    if (!message) return
    setSendingDmId(conversation.id)
    try {
      await sendDirectMessage(conversation.recipientId, message)
      setDmDrafts((current) => ({ ...current, [conversation.id]: '' }))
      toast.success('DM sent')
    } catch (error: any) {
      toast.error(error?.message || 'Could not send the DM')
    } finally {
      setSendingDmId(null)
    }
  }

  return (
    <div className="space-y-8 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Engagement</h1>
        <p className="text-muted-foreground mt-1">Manage comments, DMs, and audience interactions.</p>
      </div>

      {connected === false ? (
        <Card className="shadow-sm border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Inbox className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground text-sm">Connect Instagram to manage comments</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex gap-2">
            <Button variant={activeTab === 'comments' ? 'default' : 'outline'} onClick={() => setActiveTab('comments')}>
              Comments
            </Button>
            <Button variant={activeTab === 'dms' ? 'default' : 'outline'} onClick={() => setActiveTab('dms')}>
              Direct messages
            </Button>
          </div>

          {activeTab === 'comments' ? (
            loading ? (
              <Card className="shadow-sm">
                <CardContent className="flex items-center justify-center py-16">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </CardContent>
              </Card>
            ) : comments.length === 0 ? (
              <Card className="shadow-sm border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                  <Inbox className="h-12 w-12 text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground text-sm">No recent comments found</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {comments.map((comment) => (
                  <Card key={comment.id} className="shadow-sm">
                    <CardContent className="space-y-3 p-4">
                      <div>
                        <p className="text-sm font-medium">@{comment.username}</p>
                        <p className="text-sm mt-1">{comment.text}</p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <textarea
                          value={drafts[comment.id] || ''}
                          onChange={(event) => setDrafts((current) => ({ ...current, [comment.id]: event.target.value }))}
                          placeholder="Write a reply..."
                          className="min-h-20 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm resize-none"
                        />
                        <div className="flex sm:flex-col gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            disabled={generatingId === comment.id}
                            onClick={() => generateReply(comment)}
                            className="gap-2"
                          >
                            {generatingId === comment.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                            AI reply
                          </Button>
                          <Button
                            type="button"
                            disabled={!drafts[comment.id]?.trim() || replyingId === comment.id}
                            onClick={() => sendReply(comment)}
                            className="gap-2"
                          >
                            {replyingId === comment.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                            Send
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )
          ) : conversations.length === 0 ? (
            <Card className="shadow-sm border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <Inbox className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground text-sm">No accessible Instagram conversations</p>
                <p className="text-muted-foreground/60 text-xs mt-1">
                  Meta account and messaging permissions must allow conversations.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {conversations.map((conversation) => (
                <Card key={conversation.id} className="shadow-sm">
                  <CardContent className="space-y-3 p-4">
                    <div>
                      <p className="text-sm font-medium">{conversation.name}</p>
                      {conversation.lastMessage && (
                        <p className="text-sm mt-1 text-muted-foreground">{conversation.lastMessage}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <textarea
                        value={dmDrafts[conversation.id] || ''}
                        onChange={(event) => setDmDrafts((current) => ({ ...current, [conversation.id]: event.target.value }))}
                        placeholder="Write a DM..."
                        className="min-h-20 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm resize-none"
                      />
                      <Button
                        type="button"
                        disabled={!dmDrafts[conversation.id]?.trim() || sendingDmId === conversation.id}
                        onClick={() => sendDm(conversation)}
                        className="gap-2 self-start"
                      >
                        {sendingDmId === conversation.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                        Send
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
