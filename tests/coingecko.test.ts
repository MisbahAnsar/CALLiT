import { afterEach, describe, expect, it } from "vitest"
import fixture from "./fixtures/token-price.json"
import {
  clearCoinGeckoCache,
  coinGeckoConfig,
  getTokenPrices,
  setCoinGeckoFetch,
  settlementCandlePath,
} from "../lib/coingecko"

const KEY = "test-key-not-real"

afterEach(() => {
  setCoinGeckoFetch(null)
  clearCoinGeckoCache()
  delete process.env.COINGECKO_API_KEY
  delete process.env.COINGECKO_API_TIER
})

describe("coingecko client", () => {
  it("switches tier, header, and never puts the key in the query", async () => {
    process.env.COINGECKO_API_KEY = KEY
    process.env.COINGECKO_API_TIER = "demo"
    expect(coinGeckoConfig().header).toBe("x-cg-demo-api-key")
    expect(coinGeckoConfig().base).toBe("https://api.coingecko.com/api/v3")
    process.env.COINGECKO_API_TIER = "pro"
    expect(coinGeckoConfig().header).toBe("x-cg-pro-api-key")
    expect(coinGeckoConfig().base).toBe("https://pro-api.coingecko.com/api/v3")

    let seen = ""
    let header = ""
    setCoinGeckoFetch(async (input, init) => {
      seen = String(input)
      header = new Headers(init?.headers).get("x-cg-pro-api-key") ?? ""
      return new Response(JSON.stringify(fixture), { status: 200 })
    })
    const prices = await getTokenPrices(["So11111111111111111111111111111111111111112"])
    expect(prices[0].priceUsd).toBe(142.1834)
    expect(header).toBe(KEY)
    expect(seen.includes(KEY)).toBe(false)
    expect(seen.includes("include_24hr_price_change=true")).toBe(true)
  })

  it("retries 429 and then validates the fixture", async () => {
    process.env.COINGECKO_API_KEY = KEY
    process.env.COINGECKO_API_TIER = "demo"
    let calls = 0
    setCoinGeckoFetch(async () => {
      calls += 1
      if (calls < 3) return new Response("busy", { status: 429 })
      return new Response(JSON.stringify(fixture), { status: 200 })
    })
    const prices = await getTokenPrices(["So11111111111111111111111111111111111111112"])
    expect(calls).toBe(3)
    expect(prices[0].change24h).toBe(1.2)
  })

  it("builds the settlement candle url from the spec", () => {
    expect(settlementCandlePath("pool", "token", 1_700_000_000)).toBe(
      "/onchain/networks/solana/pools/pool/ohlcv/minute?aggregate=1&before_timestamp=1699999999&limit=1&currency=usd&token=token&include_empty_intervals=true",
    )
  })
})
