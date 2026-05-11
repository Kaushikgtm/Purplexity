import { ExternalLink } from "lucide-react"
import type { Source } from "@/lib/api"

export function Sources({ sources }: { sources: Source[] }) {
  if (!sources?.length) return null

  return (
    <div className="mt-6">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
        Sources
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {sources.map((s, i) => {
          const host = safeHostname(s.url)
          return (
            <a
              key={s.url + i}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2 px-3 py-2.5 rounded-lg border border-border bg-card hover:bg-accent hover:text-accent-foreground transition-colors group"
            >
              <span className="size-5 shrink-0 rounded-md bg-muted text-[10px] font-medium flex items-center justify-center text-muted-foreground mt-0.5">
                {i + 1}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-sm truncate">{s.title || host}</div>
                <div className="text-xs text-muted-foreground truncate">{host}</div>
              </div>
              <ExternalLink className="size-3.5 opacity-0 group-hover:opacity-60 mt-1 shrink-0" />
            </a>
          )
        })}
      </div>
    </div>
  )
}

function safeHostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return url
  }
}
