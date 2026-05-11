import { createClient } from "@/lib/client"
import { Button } from "@/components/ui/button"
import { Sparkles } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"
import { Navigate } from "react-router-dom"

const supabase = createClient()

export default function Auth() {
  const { user, loading } = useAuth()

  // Already signed in? Skip the auth page.
  if (!loading && user) {
    return <Navigate to="/" replace />
  }

  async function login(provider: "google" | "github") {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/`,
      },
    })
    if (error) {
      alert("Error signing in: " + error.message)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center gap-3 mb-10">
          <div className="size-12 rounded-2xl bg-sidebar-primary/20 text-sidebar-primary flex items-center justify-center">
            <Sparkles className="size-6" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">purplexity</h1>
          <p className="text-sm text-muted-foreground text-center">
            Sign in to start asking
          </p>
        </div>

        <div className="space-y-2">
          <Button
            variant="outline"
            size="lg"
            className="w-full h-11 rounded-xl"
            onClick={() => login("google")}
          >
            <GoogleIcon />
            Continue with Google
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="w-full h-11 rounded-xl"
            onClick={() => login("github")}
          >
            <GitHubIcon />
            Continue with GitHub
          </Button>
        </div>

        <p className="text-xs text-muted-foreground text-center mt-8">
          By continuing you agree to our terms of service.
        </p>
      </div>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.4-1.6 4.1-5.5 4.1-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.7 14.6 2.8 12 2.8 6.9 2.8 2.8 6.9 2.8 12s4.1 9.2 9.2 9.2c5.3 0 8.8-3.7 8.8-9 0-.6-.1-1.1-.2-1.6H12z"/>
    </svg>
  )
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
      <path d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.8 10.9.6.1.8-.2.8-.6v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2.9-.3 1.9-.4 2.9-.4s2 .1 2.9.4c2.2-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.5-2.7 5.5-5.3 5.8.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6 4.5-1.5 7.8-5.8 7.8-10.9C23.5 5.7 18.3.5 12 .5z"/>
    </svg>
  )
}
