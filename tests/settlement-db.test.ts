import { afterAll, describe, expect, it } from "vitest"
import { eq } from "drizzle-orm"
import { closeDb, getDb } from "../lib/db/index"
import { guesses, results, rooms, settlements } from "../lib/db/schema"
import { saveSettlement } from "../lib/db/queries"
import { rankGuesses } from "../lib/ranking"
import { toGuessScaled } from "../lib/guess"

const enabled = Boolean(process.env.DATABASE_URL)
const candle = { timestamp: 1_000, open: 1, high: 2, low: 1, close: 100, volume: 1 }

describe.skipIf(!enabled)("idempotent settlement store", () => {
  const roomId = crypto.randomUUID()

  afterAll(async () => {
    const db = getDb()
    await db.delete(results).where(eq(results.roomId, roomId))
    await db.delete(settlements).where(eq(settlements.roomId, roomId))
    await db.delete(guesses).where(eq(guesses.roomId, roomId))
    await db.delete(rooms).where(eq(rooms.id, roomId))
    await closeDb()
  })

  it("writes the same ranking twice", async () => {
    const db = getDb()
    await db.insert(rooms).values({
      id: roomId,
      code: `t${roomId.slice(0, 5)}`,
      hostWallet: "wallet-a",
      tokenAddress: "token",
      tokenSymbol: "SOL",
      tokenName: "Solana",
      poolAddress: "pool",
      closesAt: new Date("2026-06-01T12:00:00Z"),
      settlesAt: new Date("2026-06-01T13:00:00Z"),
    })
    const record = { price: 100, candle, cancelled: false, evidence: "locked" }
    const guessesIn = [
      { wallet: "wallet-a", guessScaled: toGuessScaled("100") },
      { wallet: "wallet-b", guessScaled: toGuessScaled("110") },
    ]
    const first = await saveSettlement(roomId, record, guessesIn)
    const second = await saveSettlement(roomId, { ...record, price: 999, evidence: "changed" }, guessesIn)
    expect(second.price).toBe(first.price)
    expect(second.evidence).toBe("locked")
    const stored = await db.select().from(results).where(eq(results.roomId, roomId))
    const ranked = rankGuesses(guessesIn, 100)
    expect(stored).toHaveLength(2)
    expect(stored.find((row) => row.wallet === "wallet-a")?.points).toBe(ranked.find((row) => row.wallet === "wallet-a")?.points)
  })
})
