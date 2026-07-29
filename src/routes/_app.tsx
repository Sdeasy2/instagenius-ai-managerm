import { Outlet, createFileRoute, Link, useRouterState } from '@tanstack/react-router'
import { useAuth } from '@/hooks/useAuth'
import { blink } from '@/blink/client'
import { BlinkClientBoundary } from '@/components/BlinkClientBoundary'
import { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Sparkles,
  BarChart3,
  MessageCircle,
  LogOut,
  PanelLeft,
  Camera,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

const SIDEBAR_KEY = 'instagenius_sidebar'

const NAV_ITEMS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/content', icon: Sparkles, label: 'Content Studio' },
  { href: '/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/engagement', icon: MessageCircle, label: 'Engagement' },
]

function SidebarSkeleton() {
  return (
    <div className="flex min-h-dvh w-full">
      <div className="w-[15rem] shrink-0 border-r border-border bg-sidebar p-3 space-y-4">
        <div className="flex items-center gap-2 px-2">
          <div className="h-7 w-7 rounded-md bg-muted animate-pulse" />
          <div className="h-4 w-24 rounded bg-muted animate-pulse" />
        </div>
        <div className="space-y-1 pt-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-8 rounded-md bg-muted/50 animate-pulse" />
          ))}
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    </div>
  )
}

function AuthGate() {
  const { isLoading, user, login, logout } = useAuth()
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false
    return localStorage.getItem(SIDEBAR_KEY) === 'true'
  })
  const [igStatus, setIgStatus] = useState<'loading' | 'connected' | 'disconnected'>('disconnected')
  const routerState = useRouterState()

  useEffect(() => {
    if (!user) return
    blink.connectors.status('composio_instagram' as any).then((s) => {
      setIgStatus(s.data.connected ? 'connected' : 'disconnected')
    }).catch(() => setIgStatus('disconnected'))
  }, [user])

  const connectIg = () => {
    // Open Instagram OAuth connection — user connects in project settings
    const url = `https://blink.new/projects/insta-ai-manager-aqwed9h7/settings/integrations`
    window.open(url, '_blank')
  }

  const toggleCollapsed = () => {
    setCollapsed((v) => {
      const next = !v
      localStorage.setItem(SIDEBAR_KEY, String(next))
      return next
    })
  }

  if (isLoading) return <SidebarSkeleton />

  if (!user) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="space-y-3">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 shadow-lg">
            <Sparkles className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight font-[Lora]">InstaGenius</h1>
          <p className="max-w-sm text-muted-foreground">
            AI-powered Instagram manager. Generate posts, analyze performance, and engage your audience — all in one place.
          </p>
        </div>
        <Button size="lg" onClick={login} className="rounded-xl px-8 h-11 shadow-lg">
          Get Started
        </Button>
      </div>
    )
  }

  const currentPath = routerState.location.pathname

  return (
    <div className="flex min-h-dvh w-full">
      {/* Sidebar */}
      <aside
        className={cn(
          'flex flex-col bg-sidebar border-r border-sidebar-border shrink-0',
          'transition-[width] duration-200 ease-linear overflow-hidden',
          collapsed ? 'w-[3rem]' : 'w-[15rem]'
        )}
      >
        {/* Header */}
        <div className={cn(
          'flex items-center gap-2 shrink-0 h-[52px] px-3 border-b border-sidebar-border',
          collapsed && 'justify-center px-2'
        )}>
          {!collapsed && (
            <>
              <div className="flex items-center justify-center h-7 w-7 rounded-lg bg-gradient-to-br from-rose-500 to-orange-500 text-primary-foreground text-xs font-bold shrink-0">
                I
              </div>
              <span className="flex-1 font-semibold text-sm truncate">InstaGenius</span>
            </>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 shrink-0 text-muted-foreground hover:text-foreground"
            onClick={toggleCollapsed}
          >
            <PanelLeft className={cn('h-4 w-4 transition-transform duration-200', collapsed && 'rotate-180')} />
          </Button>
        </div>

        {/* Nav */}
        <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-2 py-3 space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const isActive = currentPath === item.href
            const linkContent = (
              <Link
                to={item.href}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg text-sm transition-colors',
                  collapsed ? 'justify-center w-8 h-8 mx-auto' : 'px-3 py-2 w-full',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                    : 'text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground'
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            )
            if (collapsed) {
              return (
                <div key={item.href} className="flex justify-center" title={item.label}>
                  {linkContent}
                </div>
              )
            }
            return <div key={item.href}>{linkContent}</div>
          })}
        </nav>

        {/* Footer */}
        <div className={cn(
          'shrink-0 border-t border-sidebar-border',
          collapsed ? 'flex flex-col items-center gap-1 p-2' : 'p-3 space-y-1'
        )}>
          {collapsed ? (
            <button
              onClick={logout}
              className="flex items-center justify-center h-8 w-8 rounded-lg hover:bg-sidebar-accent transition-colors"
              title="Sign out"
            >
              <LogOut className="h-4 w-4 text-muted-foreground" />
            </button>
          ) : (
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 rounded-lg px-2 py-1.5">
                <Avatar className="h-6 w-6 shrink-0">
                  <AvatarFallback className="text-[10px] bg-gradient-to-br from-rose-500 to-orange-500 text-primary-foreground">
                    {user.email?.[0]?.toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-xs font-medium leading-tight truncate">{user.email}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                className="w-full justify-start px-2 gap-2 text-muted-foreground hover:text-foreground h-7 text-xs"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                Sign out
              </Button>
            </div>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0 overflow-y-auto bg-background">
        {/* Instagram connection banner */}
        {igStatus === 'disconnected' && (
          <div className="flex items-center gap-3 px-6 py-2.5 bg-amber-500/10 border-b border-amber-500/20">
            <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
            <p className="text-xs text-amber-600 dark:text-amber-400 flex-1">
              Connect your Instagram account to unlock real data, auto-publishing, and engagement features.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={connectIg}
              className="h-7 text-xs gap-1.5 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
            >
              <ExternalLink className="h-3 w-3" />
              Connect Instagram
            </Button>
          </div>
        )}
        {igStatus === 'connected' && (
          <div className="flex items-center gap-2 px-6 py-2 bg-emerald-500/10 border-b border-emerald-500/20">
            <Camera className="h-4 w-4 text-emerald-500" />
            <p className="text-xs text-emerald-600 dark:text-emerald-400">Instagram connected</p>
          </div>
        )}
        <div className="p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

export const Route = createFileRoute('/_app')({
  head: () => ({
    meta: [
      { title: 'InstaGenius · AI Instagram Manager' },
      { name: 'description', content: 'AI-powered Instagram manager. Generate posts, analyze performance, and engage your audience.' },
    ],
  }),
  component: AppLayout,
})

function AppLayout() {
  return (
    <BlinkClientBoundary fallback={<SidebarSkeleton />}>
      <AuthGate />
    </BlinkClientBoundary>
  )
}