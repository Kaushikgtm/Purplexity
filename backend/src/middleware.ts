import type { Request, Response, NextFunction } from "express"
import { createClient } from "./client"
import { prisma } from "./db"

const supabase = createClient()

// Declaration merging — Express.Request gets a userId attached by this middleware.
declare global {
  namespace Express {
    interface Request {
      userId?: string
    }
  }
}

export async function middleware(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  const token = header?.startsWith("Bearer ") ? header.slice(7) : header

  if (!token) {
    return res.status(401).json({ message: "Missing Authorization header" })
  }

  const { data, error } = await supabase.auth.getUser(token)

  // Narrow the Supabase user once — every line below sees a non-null `user`.
  const user = data?.user
  if (error || !user) {
    return res.status(403).json({ message: "Invalid or expired token" })
  }

  // Upsert keyed on the primary key — first call inserts, every later call is a no-op.
  await prisma.user.upsert({
    where: { id: user.id },
    update: {},
    create: {
      id: user.id,
      supabaseId: user.id,
      email: user.email ?? "",
      provider: user.app_metadata.provider === "google" ? "Google" : "Github",
      name: user.user_metadata?.full_name ?? user.user_metadata?.name ?? "",
    },
  })

  req.userId = user.id
  next()
}
