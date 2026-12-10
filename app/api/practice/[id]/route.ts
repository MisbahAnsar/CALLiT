import { fromGuessScaled } from "@/lib/guess"
import { practiceStats, settlePractice } from "@/lib/game"
import { assertGuestId, jsonError } from "@/lib/http"
import { now } from "@/lib/time"

export const runtime = "nodejs"

export async function GET(request: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params
    const guestId = assertGuestId(new URL(request.url).searchParams.get("guestId"))
    const round = await settlePractice(id, guestId, now())
    if (!round) return Response.json({ error: "round not found" }, { status: 404 })
    const stats = await practiceStats(guestId)
    return Response.json({
      serverNow: now().toISOString(),
      id: round.id,
      guestName: round.guestName,
      tokenSymbol: round.tokenSymbol,
      tokenAddress: round.tokenAddress,
      poolAddress: round.poolAddress,
      horizonMinutes: round.horizonMinutes,
      guess: fromGuessScaled(round.guessScaled),
      settlesAt: round.settlesAt.toISOString(),
      status: round.status,
      price: round.price,
      candle: round.candle,
      error: round.error,
      points: round.points,
      evidence: round.evidence,
      ...stats,
      promptFriends: stats.played >= 2,
    })
  } catch (error) {
    return jsonError(error)
  }
}
