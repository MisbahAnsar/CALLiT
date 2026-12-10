import { settleDue } from "@/lib/game"
import { jsonError } from "@/lib/http"
import { now } from "@/lib/time"

export const runtime = "nodejs"

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  return request.headers.get("authorization") === `Bearer ${secret}`
}

export async function GET(request: Request) {
  try {
    if (!authorized(request)) return Response.json({ error: "unauthorized" }, { status: 401 })
    return Response.json(await settleDue(now()))
  } catch (error) {
    return jsonError(error)
  }
}

export const POST = GET
