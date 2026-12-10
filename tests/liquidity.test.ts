import { describe, expect, it } from "vitest"
import { passesLiquidity, pickTopPool } from "../lib/liquidity"

describe("liquidity guard", () => {
  it("requires reserve and 24h volume floors, and only the top pool counts", () => {
    expect(passesLiquidity(100_000, 50_000)).toBe(true)
    expect(passesLiquidity(99_999, 50_000)).toBe(false)
    expect(passesLiquidity(100_000, 49_999)).toBe(false)
    const pools = [
      { address: "thin", reserveInUsd: 10, volumeH24Usd: 10 },
      { address: "deep", reserveInUsd: 1_000_000, volumeH24Usd: 1_000_000 },
    ]
    expect(pickTopPool(pools)).toBeNull()
    expect(pickTopPool(pools.slice(1))?.address).toBe("deep")
  })
})
