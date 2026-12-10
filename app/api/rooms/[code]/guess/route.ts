import { PublicKey } from "@solana/web3.js"
import { commitmentHex, memoText } from "@/lib/commitment"
import { saveGuess, getRoomByCode } from "@/lib/db/queries"
import { HttpError, jsonError, viewerWallet } from "@/lib/http"
import { toGuessScaled } from "@/lib/guess"
import { confirmGuessTransaction } from "@/lib/solana"
import { now } from "@/lib/time"

export const runtime = "nodejs"

export async function POST(request: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    const wallet = await viewerWallet()
    if (!wallet) throw new HttpError("connect a wallet first", 401)
    const { code } = await ctx.params
    const room = await getRoomByCode(code)
    if (!room) throw new HttpError("room not found", 404)
    const body = (await request.json()) as { guess?: string; salt?: string; signedTransaction?: string }
    if (!body.guess || !body.salt || !body.signedTransaction) throw new HttpError("missing guess", 400)
    const current = now()
    if (current.getTime() > room.closesAt.getTime()) throw new HttpError("guesses are closed", 400)
    const guessScaled = toGuessScaled(body.guess)
    const commitment = await commitmentHex(room.id, wallet, guessScaled, body.salt)
    const expected = memoText(room.id, commitment)
    const signature = await confirmGuessTransaction(Buffer.from(body.signedTransaction, "base64"), expected, new PublicKey(wallet))
    const confirmed = await import("@/lib/solana").then((mod) => mod.readConfirmedMemo(signature))
    if (!confirmed || confirmed.memo !== expected || !confirmed.signers.includes(wallet)) {
      throw new HttpError("the memo onchain does not match this guess", 400)
    }
    await saveGuess({
      roomId: room.id,
      wallet,
      guessScaled,
      salt: body.salt,
      commitment,
      memoSignature: signature,
      now: current,
    })
    return Response.json({ ok: true, signature })
  } catch (error) {
    return jsonError(error)
  }
}
