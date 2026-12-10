import { getTrending } from "@/lib/coingecko"
import { jsonError } from "@/lib/http"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  try {
    return Response.json({ tokens: await getTrending() })
  } catch (error) {
    return jsonError(error)
  }
}
