import { getRoomByCode } from "@/lib/db/queries"
import { HttpError, jsonError, viewerWallet } from "@/lib/http"
import { assertGuessAllowed } from "@/lib/guess-rules"
import { buildGuessTransaction, freshBlockhash, loadFeePayer, serializeTx } from "@/lib/solana"
import { PublicKey } from "@solana/web3.js"
import { now } from "@/lib/time"
import { getDb } from "@/lib/db/index"
import { guesses, players } from "@/lib/db/schema"
import { eq } from "drizzle-orm"

export const runtime = "nodejs"

export async function POST(request: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    const wallet = await viewerWallet()
    if (!wallet) throw new HttpError("connect a wallet first", 401)
    const { code } = await ctx.params
    const room = await getRoomByCode(code)
    if (!room) throw new HttpError("room not found", 404)
    const body = (await request.json()) as { commitment?: string }
    if (!body.commitment || !/^[0-9a-f]{64}$/i.test(body.commitment)) throw new HttpError("bad commitment", 400)
    const db = getDb()
    const guessRows = await db.select().from(guesses).where(eq(guesses.roomId, room.id))
    const playerRows = await db.select().from(players).where(eq(players.roomId, room.id))
    assertGuessAllowed({
      now: now(),
      closesAt: room.closesAt,
      alreadyGuessed: guessRows.some((guess) => guess.wallet === wallet),
      playerCount: playerRows.length,
      walletInRoom: playerRows.some((player) => player.wallet === wallet),
    })
    const payer = loadFeePayer()
    const tx = buildGuessTransaction({
      feePayer: payer.publicKey,
      player: new PublicKey(wallet),
      blockhash: await freshBlockhash(),
      roomId: room.id,
      commitment: body.commitment.toLowerCase(),
    })
    return Response.json({ transaction: serializeTx(tx), roomId: room.id })
  } catch (error) {
    return jsonError(error)
  }
}
