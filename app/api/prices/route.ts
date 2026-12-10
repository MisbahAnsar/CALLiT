import { getTokenPrices } from "@/lib/coingecko"
import { jsonError } from "@/lib/http"
import { looksLikeMint } from "@/lib/tokens"
import { now } from "@/lib/time"

export const runtime = "nodejs"

export async function GET(request: Request) {
  try {
    const addresses = (new URL(request.url).searchParams.get("addresses") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(looksLikeMint)
      .slice(0, 20)
    return Response.json({ prices: await getTokenPrices(addresses), serverNow: now().toISOString() })
  } catch (error) {
    return jsonError(error)
  }
}
