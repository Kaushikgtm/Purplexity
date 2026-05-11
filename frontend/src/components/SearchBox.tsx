import { useState, type FormEvent, type KeyboardEvent } from "react"
import { ArrowUp, Globe, LoaderCircle } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = {
  onSubmit: (query: string) => void
  disabled?: boolean
  loading?: boolean
  placeholder?: string
  autoFocus?: boolean
  size?: "default" | "compact"
}

export function SearchBox({
  onSubmit,
  disabled = false,
  loading = false,
  placeholder = "Ask anything…",
  autoFocus = false,
  size = "default",
}: Props) {
  const [value, setValue] = useState("")

  function submit() {
    const q = value.trim()
    if (!q || disabled || loading) return
    onSubmit(q)
    setValue("")
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault()
    submit()
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className={cn(
        "w-full rounded-2xl border border-border bg-card",
        "shadow-[0_1px_0_rgba(255,255,255,0.04)_inset,0_8px_24px_rgba(0,0,0,0.18)]",
        "focus-within:border-ring/60 transition-colors",
      )}
    >
      <textarea
        autoFocus={autoFocus}
        rows={size === "compact" ? 1 : 2}
        value={value}
        disabled={disabled}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={cn(
          "w-full resize-none bg-transparent outline-none px-5 pt-4 pb-2",
          "text-foreground placeholder:text-muted-foreground/60",
          size === "compact" ? "text-sm" : "text-[15px]",
        )}
      />
      <div className="flex items-center justify-between px-3 pb-3">
        <div className="flex items-center gap-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-muted-foreground bg-muted/60">
            <Globe className="size-3.5" />
            Search
          </div>
        </div>
        <button
          type="submit"
          disabled={disabled || loading || !value.trim()}
          aria-label="Send"
          className={cn(
            "size-9 rounded-full flex items-center justify-center transition-colors",
            "bg-primary text-primary-foreground hover:bg-primary/90",
            "disabled:opacity-30 disabled:cursor-not-allowed",
          )}
        >
          {loading ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <ArrowUp className="size-4" />
          )}
        </button>
      </div>
    </form>
  )
}
