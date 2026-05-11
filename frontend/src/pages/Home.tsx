import { useNavigate } from "react-router-dom"
import { SearchBox } from "@/components/SearchBox"

const SUGGESTIONS = [
  "Explain quantum computing in simple terms",
  "Latest breakthroughs in fusion energy",
  "Compare TypeScript and Rust for backend work",
  "How does Supabase auth actually work under the hood?",
]

export default function Home() {
  const navigate = useNavigate()

  function startConversation(query: string) {
    // Hand off the pending query to the Conversation page via router state.
    // The Conversation page calls /askpurplexity, reads the new conversation id
    // from the X-Conversation-Id response header, and replaces the URL.
    navigate("/c/new", { state: { pendingQuery: query } })
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-2xl">
        <h1 className="text-center text-5xl sm:text-6xl font-semibold tracking-tight mb-8 text-foreground/90">
          purplexity
        </h1>

        <SearchBox
          onSubmit={startConversation}
          autoFocus
          placeholder="Ask anything…"
        />

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => startConversation(s)}
              className="text-left px-4 py-3 rounded-xl border border-border bg-card hover:bg-accent hover:text-accent-foreground text-sm text-muted-foreground transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
