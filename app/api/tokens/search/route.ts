import { searchTokens } from "@/lib/coingecko"
import { jsonError, HttpError } from "@/lib/http"
import { passesLiquidity } from "@/lib/liquidity"

export const runtime = "nodejs"

export async function GET(request: Request) {
  try {
    const query = new URL(request.url).searchParams.get("q")?.trim() ?? ""
    if (query.length < 2) throw new HttpError("type at least 2 characters", 400)
    const hits = await searchTokens(query.slice(0, 40))
    return Response.json({
      tokens: hits.map((hit) => ({ ...hit, tradable: passesLiquidity(hit.reserveInUsd, hit.volumeH24Usd) })),
    })
  } catch (error) {
    return jsonError(error)
  }
}
