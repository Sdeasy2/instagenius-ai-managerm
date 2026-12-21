import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { blink } from '@/blink/client'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Sparkles, Copy, RefreshCw, Hash } from 'lucide-react'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { useInstagram } from '@/hooks/useInstagram'
import type { PostsRow } from '@/lib/db-types'
import { extractGeneratedContent, isPostDue } from '@/lib/content'

const SYSTEM_PROMPT = `You are a professional Instagram social media strategist and content creator.

When given a topic or vibe, generate:
1. A catchy, engaging Instagram caption (2-4 sentences, emoji-friendly)
2. 15-20 relevant, trending hashtags (mix of broad and niche)
3. 3 alternative caption variations (short, long, question-based)

Format your response as JSON:
{
  "caption": "...",
  "hashtags": ["#tag1", "#tag2", ...],
  "variations": ["alt1", "alt2", "alt3"]
}

Captions should feel authentic and match the brand voice. Use line breaks strategically.`

function ContentStudioPage() {
  const { user } = useAuth()
  const { connected, publishImage } = useInstagram()
  const [topic, setTopic] = useState('')
  const [vibe, setVibe] = useState('professional')
  const [imageUrl, setImageUrl] = useState('')
  const [scheduledFor, setScheduledFor] = useState('')
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [result, setResult] = useState<{ caption: string; hashtags: string[]; variations: string[] } | null>(null)

  useEffect(() => {
    if (!user || !connected) return

    let cancelled = false
    const processDuePosts = async () => {
      try {
        const scheduledPosts = await blink.db.table<PostsRow>('posts').list({
          where: { userId: user.id, status: 'scheduled' },
          orderBy: { scheduledFor: 'asc' },
          limit: 50,
        })
        for (const post of scheduledPosts) {
          if (cancelled || !isPostDue(post.scheduledFor)) continue
          if (!post.imageUrl) {
            await blink.db.table<PostsRow>('posts').update(post.id, {
              status: 'failed',
            })
            continue
          }
          await publishImage(post.imageUrl, post.caption)
          await blink.db.table<PostsRow>('posts').update(post.id, {
            status: 'published',
            scheduledFor: null,
          })
          toast.success('Scheduled post published')
        }
      } catch (error: any) {
        toast.error(error?.message || 'Could not process scheduled posts')
      }
    }

    void processDuePosts()
    const timer = window.setInterval(() => void processDuePosts(), 60_000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [connected, publishImage, user])

  const generateContent = async () => {
    if (!topic.trim()) {
      toast.error('Enter a topic or idea first')
      return
    }
    setGenerating(true)
    setResult(null)
    try {
      const { text } = await blink.ai.generateText({
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `Topic: ${topic}\nVibe: ${vibe}\nGenerate caption, hashtags, and 3 variations.` },
        ],
        maxTokens: 800,
      })
      const parsed = extractGeneratedContent(text)
      setResult(parsed)
      toast.success('Content generated!')
    } catch (error: any) {
      toast.error(error?.message || 'Generation failed. Try again.')
    } finally {
      setGenerating(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied!')
  }

  const savePost = async (status: 'draft' | 'scheduled') => {
    if (!result || !user) return
    if (status === 'scheduled' && (!scheduledFor || new Date(scheduledFor).getTime() <= Date.now())) {
      toast.error('Choose a future scheduled date')
      return
    }
    setSaving(true)
    try {
      await blink.db.table<PostsRow>('posts').create({
        userId: user.id,
        caption: `${result.caption}\n\n${result.hashtags.join(' ')}`,
        hashtags: result.hashtags.join(' '),
        imageUrl: imageUrl.trim() || null,
        imagePrompt: topic,
        status,
        scheduledFor: status === 'scheduled' ? new Date(scheduledFor).toISOString() : null,
      })
      toast.success(status === 'scheduled' ? 'Post scheduled' : 'Draft saved')
    } catch (error: any) {
      toast.error(error?.message || 'Could not save the post')
    } finally {
      setSaving(false)
    }
  }

  const publishNow = async () => {
    if (!result) return
    if (!connected) {
      toast.error('Connect Instagram before publishing')
      return
    }
    if (!imageUrl.trim()) {
      toast.error('Add a public image URL to publish')
      return
    }
    setPublishing(true)
    try {
      await publishImage(imageUrl.trim(), `${result.caption}\n\n${result.hashtags.join(' ')}`)
      if (user) {
        await blink.db.table<PostsRow>('posts').create({
          userId: user.id,
          caption: `${result.caption}\n\n${result.hashtags.join(' ')}`,
          hashtags: result.hashtags.join(' '),
          imageUrl: imageUrl.trim(),
          imagePrompt: topic,
          status: 'published',
          scheduledFor: null,
        })
      }
      toast.success('Published on Instagram')
    } catch (error: any) {
      toast.error(error?.message || 'Instagram publishing failed')
    } finally {
      setPublishing(false)
    }
  }

  const vibeOptions = [
    { id: 'professional', label: 'Professional', emoji: '💼' },
    { id: 'casual', label: 'Casual', emoji: '👋' },
    { id: 'inspirational', label: 'Inspirational', emoji: '✨' },
    { id: 'humorous', label: 'Humorous', emoji: '😄' },
    { id: 'aesthetic', label: 'Aesthetic', emoji: '🎨' },
    { id: 'bold', label: 'Bold', emoji: '🔥' },
  ]

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Content Studio</h1>
        <p className="text-muted-foreground mt-1">Generate AI-powered captions, hashtags, and content ideas.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Panel */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">Create Post</CardTitle>
            <CardDescription>What do you want to post about?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <label className="text-sm font-medium mb-2 block">Topic / Idea</label>
              <textarea
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., New product launch, behind the scenes, customer testimonial..."
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-ring/30 resize-none h-24 transition-all"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Public image URL</label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Schedule for</label>
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Vibe</label>
              <div className="flex flex-wrap gap-2">
                {vibeOptions.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setVibe(opt.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-150 ${
                      vibe === opt.id
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                    }`}
                  >
                    {opt.emoji} {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <Button
              onClick={generateContent}
              disabled={generating || !topic.trim()}
              className="w-full rounded-xl h-11 gap-2"
            >
              {generating ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Content
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Results Panel */}
        <div className="space-y-4">
          {!result && !generating && (
            <Card className="shadow-sm h-full flex items-center justify-center min-h-[300px] border-dashed">
              <CardContent className="text-center">
                <Sparkles className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-muted-foreground text-sm">Your AI-generated content will appear here</p>
                <p className="text-muted-foreground/60 text-xs mt-1">Enter a topic and hit generate</p>
              </CardContent>
            </Card>
          )}

          {generating && (
            <Card className="shadow-sm h-full flex items-center justify-center min-h-[300px]">
              <CardContent className="text-center">
                <div className="w-10 h-10 border-2 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">Crafting your content...</p>
              </CardContent>
            </Card>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="space-y-4"
            >
              {/* Caption Card */}
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold">Caption</CardTitle>
                    <button
                      onClick={() => copyToClipboard(result.caption)}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">{result.caption}</p>
                </CardContent>
              </Card>

              {/* Hashtags Card */}
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Hash className="h-3.5 w-3.5" /> Hashtags
                    </CardTitle>
                    <button
                      onClick={() => copyToClipboard(result.hashtags.join(' '))}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <Copy className="h-3 w-3" /> Copy all
                    </button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1.5">
                    {result.hashtags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center rounded-full bg-accent px-2.5 py-1 text-[11px] font-medium text-accent-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Variations Card */}
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold">Alternative Captions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {result.variations.map((v, i) => (
                    <div key={i} className="flex items-start gap-2 group">
                      <span className="text-[10px] font-mono text-muted-foreground mt-0.5 shrink-0">0{i + 1}</span>
                      <p className="text-sm flex-1">{v}</p>
                      <button
                        onClick={() => copyToClipboard(v)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground shrink-0"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="shadow-sm">
                <CardContent className="flex flex-col sm:flex-row gap-2 pt-6">
                  <Button
                    variant="outline"
                    className="flex-1"
                    disabled={saving}
                    onClick={() => savePost('draft')}
                  >
                    Save draft
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    disabled={saving}
                    onClick={() => savePost('scheduled')}
                  >
                    Save schedule
                  </Button>
                  <Button
                    className="flex-1"
                    disabled={publishing}
                    onClick={publishNow}
                  >
                    {publishing ? 'Publishing...' : 'Publish now'}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}

export const Route = createFileRoute('/_app/content')({
  head: () => ({ meta: [{ title: 'Content Studio · InstaGenius' }] }),
  component: ContentStudioPage,
})
