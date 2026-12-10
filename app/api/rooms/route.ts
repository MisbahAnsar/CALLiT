import { insertRoom } from "@/lib/db/queries"
import { windowFromInput, resolvePlayableToken } from "@/lib/game"
import { HttpError, jsonError, viewerWallet } from "@/lib/http"
import { looksLikeMint } from "@/lib/tokens"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const wallet = await viewerWallet()
    if (!wallet) throw new HttpError("connect a wallet first", 401)
    const body = (await request.json()) as { tokenAddress?: string; preset?: string; closesAt?: string; settlesAt?: string }
    if (!body.tokenAddress || !looksLikeMint(body.tokenAddress)) throw new HttpError("pick a token", 400)
    const token = await resolvePlayableToken(body.tokenAddress)
    const window = windowFromInput(body)
    const room = await insertRoom({
      hostWallet: wallet,
      tokenAddress: token.address,
      tokenSymbol: token.symbol,
      tokenName: token.name,
      tokenImage: token.imageUrl,
      poolAddress: token.poolAddress,
      closesAt: window.closesAt,
      settlesAt: window.settlesAt,
    })
    return Response.json({ code: room.code, id: room.id })
  } catch (error) {
    return jsonError(error)
  }
}
