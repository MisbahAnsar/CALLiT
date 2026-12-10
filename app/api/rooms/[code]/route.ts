import { fromGuessScaled } from "@/lib/guess"
import { settleRoomCode } from "@/lib/game"
import { jsonError, viewerWallet } from "@/lib/http"
import { roomPhase, toPublicGuesses } from "@/lib/room-view"
import { now } from "@/lib/time"

export const runtime = "nodejs"

export async function GET(_request: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params
    const current = now()
    const bundle = await settleRoomCode(code, current)
    if (!bundle) return Response.json({ error: "room not found" }, { status: 404 })
    const viewer = await viewerWallet()
    const phase = roomPhase({
      now: current,
      closesAt: bundle.room.closesAt,
      settlesAt: bundle.room.settlesAt,
      settlement: bundle.settlement ? { cancelled: bundle.settlement.cancelled } : null,
    })
    const resultByWallet = new Map(bundle.results.map((row) => [row.wallet, row]))
    return Response.json({
      serverNow: current.toISOString(),
      phase,
      room: {
        id: bundle.room.id,
        code: bundle.room.code,
        hostWallet: bundle.room.hostWallet,
        tokenAddress: bundle.room.tokenAddress,
        tokenSymbol: bundle.room.tokenSymbol,
        tokenName: bundle.room.tokenName,
        tokenImage: bundle.room.tokenImage,
        poolAddress: bundle.room.poolAddress,
        closesAt: bundle.room.closesAt.toISOString(),
        settlesAt: bundle.room.settlesAt.toISOString(),
        createdAt: bundle.room.createdAt.toISOString(),
        playerCount: bundle.players.length,
        guessedCount: bundle.guesses.length,
      },
      viewer,
      guesses: toPublicGuesses(
        bundle.guesses.map((guess) => ({
          wallet: guess.wallet,
          createdAt: guess.createdAt,
          guessScaled: guess.guessScaled,
          salt: guess.salt,
          commitment: guess.commitment,
          memoSignature: guess.memoSignature,
        })),
        viewer,
        current,
        bundle.room.closesAt,
      ).map((guess) => {
        const result = resultByWallet.get(guess.wallet)
        return {
          ...guess,
          guess: guess.guessScaled ? fromGuessScaled(guess.guessScaled) : undefined,
          error: result?.error ?? null,
          points: result?.points ?? null,
          place: result?.place ?? null,
          isWinner: result?.isWinner ?? false,
        }
      }),
      settlement: bundle.settlement
        ? {
            price: bundle.settlement.price,
            candle: bundle.settlement.candle,
            cancelled: bundle.settlement.cancelled,
            evidence: bundle.settlement.evidence,
            settledAt: bundle.settlement.settledAt.toISOString(),
          }
        : null,
    })
  } catch (error) {
    return jsonError(error)
  }
}
