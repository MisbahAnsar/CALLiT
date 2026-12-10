import { getHourlyChart } from "@/lib/coingecko"
import { HttpError, jsonError } from "@/lib/http"

export const runtime = "nodejs"

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const pool = url.searchParams.get("pool") ?? ""
    const token = url.searchParams.get("token") ?? ""
    if (!pool || !token) throw new HttpError("missing chart", 400)
    const candles = await getHourlyChart(pool, token)
    return Response.json({ candles })
  } catch (error) {
    return jsonError(error)
  }
}
