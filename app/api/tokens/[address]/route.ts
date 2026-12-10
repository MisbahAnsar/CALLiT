import { getTokenPrices } from "@/lib/coingecko"
import { jsonError } from "@/lib/http"
import { resolvePlayableToken } from "@/lib/game"
import { looksLikeMint } from "@/lib/tokens"

export const runtime = "nodejs"

export async function GET(_request: Request, ctx: { params: Promise<{ address: string }> }) {
  try {
    const { address } = await ctx.params
    if (!looksLikeMint(address)) return Response.json({ error: "that does not look like a solana token" }, { status: 400 })
    try {
      const token = await resolvePlayableToken(address)
      const [price] = await getTokenPrices([token.address])
      return Response.json({ ...token, tradable: true, priceUsd: price?.priceUsd ?? null, change24h: price?.change24h ?? null })
    } catch {
      const [price] = await getTokenPrices([address]).catch(() => [])
      return Response.json({
        address,
        tradable: false,
        priceUsd: price?.priceUsd ?? null,
        change24h: price?.change24h ?? null,
        error: "that token is too thin to play with",
      })
    }
  } catch (error) {
    return jsonError(error)
  }
}
