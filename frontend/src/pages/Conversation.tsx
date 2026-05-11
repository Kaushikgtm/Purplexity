import { useEffect, useRef, useState } from "react"
import { useLocation, useNavigate, useParams } from "react-router-dom"
import { Sparkles, User as UserIcon } from "lucide-react"
import { SearchBox } from "@/components/SearchBox"
import { Sources } from "@/components/Sources"
import {
  askPurplexity,
  followUp,
  getConversation,
  parseLlmResponse,
  type ApiMessage,
  type Source,
} from "@/lib/api"
import { cn } from "@/lib/utils"

type Turn = {
  user: string
  assistant: string
  sources: Source[]
  isStreaming?: boolean
  followUps?: string[]
}

export default function Conversation() {
  const { conversationId } = useParams<{ conversationId: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const pendingQuery = (location.state as { pendingQuery?: string } | null)?.pendingQuery

  const [turns, setTurns] = useState<Turn[]>([])
  const [activeConvId, setActiveConvId] = useState<string | null>(
    conversationId && conversationId !== "new" ? conversationId : null,
  )
  const [streaming, setStreaming] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const initRef = useRef(false)

  // Keep the conversation scrolled to the bottom as it streams
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [turns, streaming])

  // Initial load: either kick off the new conversation stream OR fetch existing.
  // Guarded by `initRef` so React StrictMode's double-effect doesn't double-fire.
  useEffect(() => {
    if (initRef.current) return
    initRef.current = true

    if (conversationId === "new") {
      if (!pendingQuery) {
        navigate("/", { replace: true })
        return
      }
      void startNewConversation(pendingQuery)
    } else if (conversationId) {
      void loadExistingConversation(conversationId)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId])

  async function loadExistingConversation(id: string) {
    try {
      const conv = await getConversation(id)
      const loaded = pairMessages(conv.messages ?? [])
      setTurns(loaded)
    } catch {
      navigate("/", { replace: true })
    }
  }

  async function startNewConversation(query: string) {
    setStreaming(true)
    setTurns([{ user: query, assistant: "", sources: [], isStreaming: true }])

    let assistantBuf = ""
    try {
      await askPurplexity(query, {
        onConversationId: (id) => {
          setActiveConvId(id)
          // Replace URL silently — don't trigger a router re-mount.
          window.history.replaceState(null, "", `/c/${id}`)
        },
        onText: (chunk) => {
          assistantBuf += chunk
          updateLastTurn({ assistant: assistantBuf })
        },
        onSources: (sources) => {
          updateLastTurn({ sources })
        },
      })
      finalizeLastTurn(assistantBuf)
    } finally {
      setStreaming(false)
    }
  }

  async function handleFollowUp(query: string) {
    if (!activeConvId || streaming) return
    setStreaming(true)
    setTurns((prev) => [...prev, { user: query, assistant: "", sources: [], isStreaming: true }])

    let assistantBuf = ""
    try {
      await followUp(activeConvId, query, {
        onText: (chunk) => {
          assistantBuf += chunk
          updateLastTurn({ assistant: assistantBuf })
        },
        onSources: (sources) => {
          updateLastTurn({ sources })
        },
      })
      finalizeLastTurn(assistantBuf)
    } finally {
      setStreaming(false)
    }
  }

  function updateLastTurn(patch: Partial<Turn>) {
    setTurns((prev) => {
      if (prev.length === 0) return prev
      const next = [...prev]
      next[next.length - 1] = { ...next[next.length - 1], ...patch }
      return next
    })
  }

  function finalizeLastTurn(rawAssistant: string) {
    const { answer, followUps } = parseLlmResponse(rawAssistant)
    setTurns((prev) => {
      if (prev.length === 0) return prev
      const next = [...prev]
      next[next.length - 1] = {
        ...next[next.length - 1],
        assistant: answer,
        followUps,
        isStreaming: false,
      }
      return next
    })
  }

  return (
    <div className="flex flex-col h-screen">
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-6 py-10 space-y-12">
          {turns.map((t, i) => (
            <div key={i} className="space-y-5">
              {/* User question */}
              <div className="flex items-start gap-3">
                <div className="size-7 rounded-full bg-muted flex items-center justify-center shrink-0 mt-1">
                  <UserIcon className="size-3.5 text-muted-foreground" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-snug">
                  {t.user}
                </h2>
              </div>

              {/* Assistant answer */}
              <div className="flex items-start gap-3">
                <div className="size-7 rounded-full bg-sidebar-primary/20 text-sidebar-primary flex items-center justify-center shrink-0 mt-1">
                  <Sparkles className="size-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
                    Answer
                  </div>
                  <div
                    className={cn(
                      "text-[15px] leading-relaxed whitespace-pre-wrap text-foreground/90",
                      t.isStreaming && !t.assistant && "text-muted-foreground italic",
                    )}
                  >
                    {t.isStreaming
                      ? stripTags(t.assistant) || "Thinking…"
                      : t.assistant || ""}
                    {t.isStreaming && t.assistant && (
                      <span className="inline-block w-1.5 h-4 bg-foreground/60 ml-1 align-middle animate-pulse" />
                    )}
                  </div>

                  <Sources sources={t.sources} />

                  {!t.isStreaming && t.followUps && t.followUps.length > 0 && (
                    <div className="mt-6">
                      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
                        Related
                      </div>
                      <div className="space-y-1">
                        {t.followUps.map((q, qi) => (
                          <button
                            key={qi}
                            onClick={() => handleFollowUp(q)}
                            disabled={streaming}
                            className="w-full text-left px-3 py-2.5 rounded-lg border border-border bg-card hover:bg-accent hover:text-accent-foreground text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Sticky follow-up input at the bottom */}
      <div className="border-t border-border bg-background/80 backdrop-blur">
        <div className="max-w-3xl mx-auto px-6 py-4">
          <SearchBox
            onSubmit={handleFollowUp}
            disabled={!activeConvId || streaming}
            loading={streaming}
            placeholder="Ask a follow-up…"
            size="compact"
          />
        </div>
      </div>
    </div>
  )
}

// While streaming we may see partial XML tags like "<ANS" — hide that
// half-tag from the user by trimming anything from the first `<` onward.
function stripTags(s: string): string {
  if (!s) return s
  // If we see a complete <ANSWER> block, show its inner content;
  // otherwise just strip anything from the first stray `<` onward.
  const m = s.match(/<ANSWER>([\s\S]*?)(<\/ANSWER>|$)/)
  if (m) return m[1].trim()
  const i = s.indexOf("<")
  return i === -1 ? s : s.slice(0, i)
}

// Turn the DB message list (User → Assistant → User → …) into Turn pairs.
function pairMessages(messages: ApiMessage[]): Turn[] {
  const turns: Turn[] = []
  let pending: { user: string } | null = null
  for (const m of messages) {
    if (m.role === "User") {
      if (pending) turns.push({ user: pending.user, assistant: "", sources: [] })
      pending = { user: m.content }
    } else {
      if (pending) {
        const { answer, followUps } = parseLlmResponse(m.content)
        // Sources aren't persisted in the DB right now, so leave empty
        turns.push({ user: pending.user, assistant: answer, sources: [], followUps })
        pending = null
      }
    }
  }
  if (pending) turns.push({ user: pending.user, assistant: "", sources: [] })
  return turns
}
