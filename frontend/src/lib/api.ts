import { BACKEND_URL } from "@/config"
import { createClient } from "@/lib/client"

const supabase = createClient()

async function getJwt(): Promise<string> {
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? ""
}

export type Source = {
  title?: string
  url: string
  content?: string
}

export type ApiConversation = {
  id: string
  title: string | null
  slug: string
  userId: string
  messages?: ApiMessage[]
}

export type ApiMessage = {
  id: string
  content: string
  role: "User" | "Assistant"
  conversationId: string
  createdAt: string
}

export async function listConversations(): Promise<ApiConversation[]> {
  const jwt = await getJwt()
  const res = await fetch(`${BACKEND_URL}/conversations`, {
    headers: { Authorization: `Bearer ${jwt}` },
  })
  if (!res.ok) throw new Error(`listConversations failed: ${res.status}`)
  return res.json()
}

export async function getConversation(id: string): Promise<ApiConversation> {
  const jwt = await getJwt()
  const res = await fetch(`${BACKEND_URL}/conversations/${id}`, {
    headers: { Authorization: `Bearer ${jwt}` },
  })
  if (!res.ok) throw new Error(`getConversation failed: ${res.status}`)
  return res.json()
}

type StreamCallbacks = {
  onText: (chunk: string) => void
  onSources: (sources: Source[]) => void
  onConversationId?: (id: string) => void
}

// Reads a streaming body shaped as:
//   <answer text...> _____SOURCE____\n <JSON sources array>
// Calls onText() for each chunk of answer text, then onSources() once with the parsed JSON.
async function readStream(res: Response, cb: StreamCallbacks): Promise<void> {
  if (!res.ok) throw new Error(`Stream request failed: ${res.status}`)

  const convId = res.headers.get("x-conversation-id")
  if (convId && cb.onConversationId) cb.onConversationId(convId)

  if (!res.body) throw new Error("No response body to stream")

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  const SEPARATOR = "_____SOURCE____\n"

  let buffer = ""
  let sentTextLen = 0
  let foundSeparator = false

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    if (!foundSeparator) {
      const idx = buffer.indexOf(SEPARATOR)
      if (idx !== -1) {
        const finalChunk = buffer.slice(sentTextLen, idx)
        if (finalChunk) cb.onText(finalChunk)
        sentTextLen = idx + SEPARATOR.length
        foundSeparator = true
      } else {
        const newText = buffer.slice(sentTextLen)
        if (newText) cb.onText(newText)
        sentTextLen = buffer.length
      }
    }
  }

  if (foundSeparator) {
    const jsonStr = buffer.slice(sentTextLen)
    try {
      cb.onSources(JSON.parse(jsonStr) as Source[])
    } catch {
      cb.onSources([])
    }
  }
}

export async function askPurplexity(query: string, cb: StreamCallbacks): Promise<void> {
  const jwt = await getJwt()
  const res = await fetch(`${BACKEND_URL}/askpurplexity`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${jwt}`,
    },
    body: JSON.stringify({ query }),
  })
  await readStream(res, cb)
}

export async function followUp(
  conversationId: string,
  query: string,
  cb: StreamCallbacks,
): Promise<void> {
  const jwt = await getJwt()
  const res = await fetch(`${BACKEND_URL}/askpurplexity/follow_up`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${jwt}`,
    },
    body: JSON.stringify({ conversationId, query }),
  })
  await readStream(res, cb)
}

// Strip the LLM's <ANSWER>...</ANSWER> + <FOLLOW_UPS>... wrapper so we can render
// the plain answer text and the follow-up suggestions separately in the UI.
export function parseLlmResponse(raw: string): { answer: string; followUps: string[] } {
  const answerMatch = raw.match(/<ANSWER>([\s\S]*?)<\/ANSWER>/)
  const answer = (answerMatch ? answerMatch[1] : raw).trim()

  const followUps: string[] = []
  const followUpsBlock = raw.match(/<FOLLOW_UPS>([\s\S]*?)<\/FOLLOW_UPS>/)
  if (followUpsBlock) {
    const questionRegex = /<question>([\s\S]*?)<\/question>/g
    let m
    while ((m = questionRegex.exec(followUpsBlock[1])) !== null) {
      followUps.push(m[1].trim())
    }
  }
  return { answer, followUps }
}
