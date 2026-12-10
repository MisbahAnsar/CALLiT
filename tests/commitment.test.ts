import { describe, expect, it } from "vitest"
import { Keypair } from "@solana/web3.js"
import { commitmentHex, memoText, parseMemo } from "../lib/commitment"
import { buildGuessTransaction, hasValidPlayerSignature } from "../lib/solana"
import bs58 from "bs58"

describe("commitments", () => {
  it("builds a stable hash and rejects a mismatch", async () => {
    const hash = await commitmentHex("room", "wallet", "14218000000", "ab".repeat(32))
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(await commitmentHex("room", "wallet", "14218000000", "ab".repeat(32))).toBe(hash)
    expect(await commitmentHex("room", "wallet", "14218000001", "ab".repeat(32))).not.toBe(hash)
    expect(parseMemo(memoText("room", hash))).toEqual({ roomId: "room", commitment: hash })
    expect(parseMemo("nope")).toBeNull()
  })

  it("requires the player signature on the memo transaction", () => {
    const player = Keypair.generate()
    const payer = Keypair.generate()
    const tx = buildGuessTransaction({
      feePayer: payer.publicKey,
      player: player.publicKey,
      blockhash: bs58.encode(Buffer.alloc(32, 3)),
      roomId: "room",
      commitment: "ab".repeat(32),
    })
    expect(hasValidPlayerSignature(tx, player.publicKey)).toBe(false)
    tx.partialSign(player)
    expect(hasValidPlayerSignature(tx, player.publicKey)).toBe(true)
    expect(Buffer.from(tx.instructions[0].data).toString("utf8")).toContain("callit:v1:room:")
  })
})
