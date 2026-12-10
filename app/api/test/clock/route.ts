import { HttpError, jsonError } from "@/lib/http"
import { fixtureClock, now, setFixtureNow } from "@/lib/time"

export const runtime = "nodejs"

function guard() {
  if (process.env.CALLIT_FIXTURES !== "1") throw new HttpError("not found", 404)
}

export async function GET() {
  try {
    guard()
    return Response.json({ now: now().toISOString(), override: fixtureClock() })
  } catch (error) {
    return jsonError(error)
  }
}

export async function POST(request: Request) {
  try {
    guard()
    const body = (await request.json()) as { now?: string | null }
    if (body.now == null) {
      setFixtureNow(null)
      return Response.json({ now: now().toISOString() })
    }
    const ms = new Date(body.now).getTime()
    if (Number.isNaN(ms)) throw new HttpError("bad time", 400)
    setFixtureNow(ms)
    return Response.json({ now: new Date(ms).toISOString() })
  } catch (error) {
    return jsonError(error)
  }
}
