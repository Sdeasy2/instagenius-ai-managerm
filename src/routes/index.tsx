import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { BlinkClientBoundary } from '@/components/BlinkClientBoundary'
import { useAuth } from '@/hooks/useAuth'
import { Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useEffect } from 'react'

function LandingPage() {
  const { isLoading, user, login } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user && !isLoading) {
      navigate({ to: '/dashboard', replace: true })
    }
  }, [user, isLoading, navigate])

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    )
  }

  if (user) {
    return null
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center bg-background">
      <div className="space-y-4">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 shadow-lg shadow-rose-500/20">
          <Sparkles className="h-8 w-8 text-primary-foreground" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight font-[Lora] text-foreground">InstaGenius</h1>
        <p className="max-w-md text-muted-foreground text-lg">
          AI-powered Instagram manager. Generate posts, analyze performance, and engage your audience — all in one place.
        </p>
      </div>
      <Button size="lg" onClick={login} className="rounded-xl px-8 h-11 shadow-lg shadow-rose-500/20">
        Get Started
      </Button>
    </div>
  )
}

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'InstaGenius · AI Instagram Manager' },
      { name: 'description', content: 'AI-powered Instagram manager for content creation, analytics, and engagement.' },
    ],
  }),
  component: () => (
    <BlinkClientBoundary fallback={
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    }>
      <LandingPage />
    </BlinkClientBoundary>
  ),
})
