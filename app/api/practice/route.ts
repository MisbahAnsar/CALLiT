import { insertPractice } from "@/lib/db/queries"
import { practiceStats, practiceWindow, resolvePlayableToken } from "@/lib/game"
import { assertGuestId, assertName, HttpError, jsonError } from "@/lib/http"
import { toGuessScaled } from "@/lib/guess"
import { looksLikeMint } from "@/lib/tokens"
import { now } from "@/lib/time"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      guestId?: string
      guestName?: string
      tokenAddress?: string
      horizonMinutes?: number
      guess?: string
    }
    const guestId = assertGuestId(body.guestId)
    const guestName = assertName(body.guestName)
    if (!body.tokenAddress || !looksLikeMint(body.tokenAddress)) throw new HttpError("pick a token", 400)
    if (body.horizonMinutes !== 5 && body.horizonMinutes !== 15 && body.horizonMinutes !== 60) {
      throw new HttpError("pick 5, 15, or 60 minutes", 400)
    }
    if (!body.guess) throw new HttpError("enter a guess", 400)
    const token = await resolvePlayableToken(body.tokenAddress)
    const round = await insertPractice({
      guestId,
      guestName,
      tokenAddress: token.address,
      tokenSymbol: token.symbol,
      poolAddress: token.poolAddress,
      horizonMinutes: body.horizonMinutes,
      guessScaled: toGuessScaled(body.guess),
      settlesAt: practiceWindow(body.horizonMinutes, now()),
    })
    const stats = await practiceStats(guestId)
    return Response.json({ id: round.id, settlesAt: round.settlesAt.toISOString(), poolAddress: round.poolAddress, ...stats })
  } catch (error) {
    return jsonError(error)
  }
}
