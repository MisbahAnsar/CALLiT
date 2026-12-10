import { PublicKey, Transaction } from "@solana/web3.js"
import { getRoomByCode } from "@/lib/db/queries"
import { appOrigin } from "@/lib/explorer"
import { buildGuessTransaction, clusterName, freshBlockhash, loadFeePayer, serializeTx } from "@/lib/solana"

export const runtime = "nodejs"

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Content-Encoding, Accept-Encoding, X-Accept-Action-Version, X-Accept-Blockchain-Ids",
  "Content-Type": "application/json",
}

function chainId() {
  const cluster = clusterName()
  if (cluster === "mainnet-beta") return "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp"
  if (cluster === "testnet") return "solana:4uhcVJyU9pJkvQyS88uRDiswHXSCkY3z"
  return "solana:EtWTRABZaYq6iMfeVKtuKhGqYQ3g7sE1Y"
}

export function OPTIONS() {
  return new Response(null, { headers: cors })
}

export async function GET(_request: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params
  const room = await getRoomByCode(code).catch(() => null)
  const origin = appOrigin()
  const symbol = room?.tokenSymbol ?? "a token"
  return Response.json(
    {
      type: "action",
      icon: `${origin}/api/og?symbol=${symbol}`,
      title: `join this room`,
      description: room ? `guess ${symbol}. closest wins. opens ${room.code}.` : "guess the price. closest wins.",
      label: "join this room",
      links: { actions: [{ label: "join this room", href: `/api/actions/join/${code}`, type: "transaction" }] },
    },
    { headers: { ...cors, "X-Action-Version": "2", "X-Blockchain-Ids": chainId() } },
  )
}

export async function POST(request: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params
    const room = await getRoomByCode(code)
    if (!room) return Response.json({ message: "room not found" }, { status: 404, headers: cors })
    const body = (await request.json()) as { account?: string }
    if (!body.account) return Response.json({ message: "missing account" }, { status: 400, headers: cors })
    const payer = loadFeePayer()
    const player = new PublicKey(body.account)
    const tx = buildGuessTransaction({
      feePayer: payer.publicKey,
      player,
      blockhash: await freshBlockhash(),
      roomId: room.id,
      commitment: "0".repeat(64),
    })
    tx.instructions[0].data = Buffer.from(`callit:join:${room.code}`, "utf8")
    tx.partialSign(payer)
    return Response.json(
      {
        transaction: serializeTx(tx as Transaction),
        message: "sign to join. then open the room to make your guess. devnet, no sol needed from you.",
      },
      { headers: cors },
    )
  } catch {
    return Response.json({ message: "open the room in a browser to join" }, { status: 400, headers: cors })
  }
}
