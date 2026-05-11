import { useEffect, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { Plus, LogOut, MessageSquare, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/useAuth"
import { listConversations, type ApiConversation } from "@/lib/api"
import { Button } from "@/components/ui/button"

export function Sidebar() {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [conversations, setConversations] = useState<ApiConversation[]>([])

  // Re-fetch the conversation list whenever the route changes, so a newly
  // created conversation shows up after navigation.
  useEffect(() => {
    if (!user) return
    listConversations()
      .then(setConversations)
      .catch(() => setConversations([]))
  }, [user, location.pathname])

  return (
    <aside className="w-64 shrink-0 h-screen sticky top-0 flex flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <div className="px-4 pt-4 pb-2 flex items-center gap-2">
        <div className="size-8 rounded-lg bg-sidebar-primary/20 flex items-center justify-center text-sidebar-primary">
          <Sparkles className="size-4" />
        </div>
        <span className="font-semibold tracking-tight">purplexity</span>
      </div>

      <div className="px-3 pt-2">
        <Button
          variant="secondary"
          size="lg"
          className="w-full justify-start gap-2 h-10 rounded-xl"
          onClick={() => navigate("/")}
        >
          <Plus className="size-4" />
          New thread
        </Button>
      </div>

      <div className="px-3 pt-4 text-xs font-medium uppercase tracking-wider text-sidebar-foreground/50">
        Recent threads
      </div>

      <nav className="flex-1 overflow-y-auto px-2 pt-2 pb-2 space-y-0.5">
        {conversations.length === 0 && (
          <div className="px-3 py-2 text-sm text-sidebar-foreground/40">
            No recent threads
          </div>
        )}
        {conversations.map((c) => {
          const active = location.pathname === `/c/${c.id}`
          return (
            <Link
              key={c.id}
              to={`/c/${c.id}`}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors",
                "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                active && "bg-sidebar-accent text-sidebar-accent-foreground",
              )}
            >
              <MessageSquare className="size-3.5 shrink-0 opacity-60" />
              <span className="truncate">{c.title || "Untitled"}</span>
            </Link>
          )
        })}
      </nav>

      {user && (
        <div className="border-t border-sidebar-border p-3 flex items-center gap-3">
          <div className="size-8 rounded-full bg-sidebar-accent text-sidebar-accent-foreground flex items-center justify-center text-sm font-medium">
            {(user.email ?? "?").charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm truncate">{user.email}</div>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={async () => {
              await signOut()
              navigate("/auth")
            }}
            aria-label="Sign out"
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      )}
    </aside>
  )
}
