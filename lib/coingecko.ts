import "server-only"
import { z } from "zod"
import type { Candle } from "./candles"
import { CURATED_TOKENS } from "./tokens"
import { passesLiquidity } from "./liquidity"

export class CoinGeckoError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = "CoinGeckoError"
    this.status = status
  }
}

export type Tier = "demo" | "pro"

export function coinGeckoConfig(env: NodeJS.ProcessEnv = process.env): {
  tier: Tier
  key: string
  base: string
  header: "x-cg-pro-api-key" | "x-cg-demo-api-key"
} {
  const tier: Tier = env.COINGECKO_API_TIER?.trim().toLowerCase() === "pro" ? "pro" : "demo"
  return {
    tier,
    key: (env.COINGECKO_API_KEY ?? "").trim(),
    base: tier === "pro" ? "https://pro-api.coingecko.com/api/v3" : "https://api.coingecko.com/api/v3",
    header: tier === "pro" ? "x-cg-pro-api-key" : "x-cg-demo-api-key",
  }
}

type FetchLike = typeof fetch
let fetchImpl: FetchLike | null = null

export function setCoinGeckoFetch(fn: FetchLike | null): void {
  fetchImpl = fn
}

const cache = new Map<string, { expires: number; value: unknown }>()

export function clearCoinGeckoCache(): void {
  cache.clear()
}

export const PRICE_TTL_MS = 30_000
export const CHART_TTL_MS = 5 * 60_000

const num = z.union([z.string(), z.number(), z.null()])

function asNumber(value: string | number | null | undefined): number | null {
  if (value == null || value === "") return null
  const parsed = typeof value === "number" ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function pick(record: Record<string, string | number | null> | undefined, address: string): string | null {
  if (!record) return null
  if (record[address] != null) return String(record[address])
  const found = Object.entries(record).find(([key]) => key.toLowerCase() === address.toLowerCase())
  return found && found[1] != null ? String(found[1]) : null
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

export async function cgGet(path: string, opts?: { ttl?: number; now?: number }): Promise<unknown> {
  if (process.env.VITEST && !fetchImpl && process.env.CALLIT_FIXTURES !== "1") {
    throw new CoinGeckoError("refusing to call coingecko from a unit test")
  }
  if (process.env.CALLIT_FIXTURES === "1" && !fetchImpl) return fixtureFor(path)

  const config = coinGeckoConfig()
  try {
    return await cgGetWith(path, config, opts)
  } catch (error) {
    if (!(error instanceof CoinGeckoError) || (error.status !== 400 && error.status !== 401 && error.status !== 403)) throw error
    const flipped = config.tier === "pro"
      ? { tier: "demo" as const, key: config.key, base: "https://api.coingecko.com/api/v3", header: "x-cg-demo-api-key" as const }
      : { tier: "pro" as const, key: config.key, base: "https://pro-api.coingecko.com/api/v3", header: "x-cg-pro-api-key" as const }
    console.error(`coingecko ${error.status} as ${config.tier}, retrying as ${flipped.tier}`)
    return cgGetWith(path, flipped, opts)
  }
}

async function cgGetWith(
  path: string,
  config: ReturnType<typeof coinGeckoConfig>,
  opts?: { ttl?: number; now?: number },
): Promise<unknown> {
  const { base, header, key } = config
  if (!key) throw new CoinGeckoError("COINGECKO_API_KEY is not set")
  const url = `${base}${path}`
  if (url.includes(key)) throw new CoinGeckoError("refusing to put the api key in the url")

  const now = opts?.now ?? Date.now()
  const hit = cache.get(path)
  if (hit && hit.expires > now) return hit.value

  const doFetch = fetchImpl ?? fetch
  let last: unknown
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8_000)
    try {
      const res = await doFetch(url, {
        headers: { [header]: key, accept: "application/json" },
        signal: controller.signal,
        cache: "no-store",
      })
      if (res.status === 429 || res.status >= 500) {
        last = new CoinGeckoError(`coingecko ${res.status}`, res.status)
        await sleep(200 * 2 ** attempt)
        continue
      }
      if (!res.ok) {
        const detail = (await res.text()).slice(0, 180).replaceAll(key, "[key]")
        throw new CoinGeckoError(`coingecko ${res.status} ${detail}`, res.status)
      }
      const json: unknown = await res.json()
      if (opts?.ttl) cache.set(path, { expires: now + opts.ttl, value: json })
      return json
    } catch (error) {
      if (error instanceof CoinGeckoError && error.status && error.status < 500 && error.status !== 429) throw error
      last = error
      if (attempt < 2 && !(error instanceof CoinGeckoError && error.status && error.status < 500)) {
        await sleep(200 * 2 ** attempt)
      } else if (!(error instanceof CoinGeckoError)) {
        await sleep(200 * 2 ** attempt)
      } else {
        throw error
      }
    } finally {
      clearTimeout(timer)
    }
  }
  throw last instanceof Error ? last : new CoinGeckoError("coingecko request failed")
}

export function tokenPricePath(addresses: string[]): string {
  return `/onchain/simple/networks/solana/token_price/${addresses.join(",")}?include_24hr_price_change=true&include_24hr_vol=true`
}

export function tokenPath(address: string): string {
  return `/onchain/networks/solana/tokens/${address}`
}

export function poolsPath(address: string): string {
  return `/onchain/networks/solana/tokens/${address}/pools?sort=h24_volume_usd_liquidity_desc`
}

export function searchPath(query: string): string {
  return `/onchain/search/pools?query=${encodeURIComponent(query)}&network=solana`
}

export function hourlyChartPath(pool: string, token: string): string {
  return `/onchain/networks/solana/pools/${pool}/ohlcv/hour?aggregate=1&limit=168&currency=usd&token=${encodeURIComponent(token)}`
}

export function settlementCandlePath(pool: string, token: string, settlesAtSec: number): string {
  return `/onchain/networks/solana/pools/${pool}/ohlcv/minute?aggregate=1&before_timestamp=${settlesAtSec - 1}&limit=1&currency=usd&token=${encodeURIComponent(token)}&include_empty_intervals=true`
}

export function trendingPath(): string {
  return "/onchain/networks/solana/trending_pools"
}

export type TokenPrice = {
  address: string
  priceUsd: number | null
  change24h: number | null
  volume24h: number | null
}

const priceSchema = z.object({
  data: z.object({
    attributes: z.object({
      token_prices: z.record(z.string(), z.union([z.string(), z.null()])),
      h24_price_change_percentage: z.record(z.string(), num).optional(),
      h24_volume_usd: z.record(z.string(), num).optional(),
    }),
  }),
})

export async function getTokenPrices(addresses: string[]): Promise<TokenPrice[]> {
  const unique = [...new Set(addresses.filter(Boolean))].slice(0, 30)
  if (unique.length === 0) return []
  const json = priceSchema.parse(await cgGet(tokenPricePath(unique), { ttl: PRICE_TTL_MS }))
  const attrs = json.data.attributes
  return unique.map((address) => ({
    address,
    priceUsd: asNumber(pick(attrs.token_prices, address)),
    change24h: asNumber(pick(attrs.h24_price_change_percentage, address)),
    volume24h: asNumber(pick(attrs.h24_volume_usd, address)),
  }))
}

const tokenSchema = z.object({
  data: z.object({
    attributes: z.object({
      address: z.string(),
      name: z.string(),
      symbol: z.string(),
      image_url: z.string().nullable().optional(),
      price_usd: num.optional(),
    }),
  }),
})

export type TokenInfo = {
  address: string
  name: string
  symbol: string
  imageUrl: string | null
  priceUsd: number | null
}

export async function getToken(address: string): Promise<TokenInfo> {
  const json = tokenSchema.parse(await cgGet(tokenPath(address)))
  const attrs = json.data.attributes
  return {
    address: attrs.address,
    name: attrs.name,
    symbol: attrs.symbol,
    imageUrl: attrs.image_url ?? null,
    priceUsd: asNumber(attrs.price_usd),
  }
}

const poolSchema = z.object({
  data: z.array(
    z.object({
      attributes: z.object({
        address: z.string(),
        name: z.string().nullable().optional(),
        reserve_in_usd: num.optional(),
        volume_usd: z.object({ h24: num.optional() }).nullable().optional(),
      }),
    }),
  ),
})

export type PoolInfo = {
  address: string
  name: string | null
  reserveInUsd: number
  volumeH24Usd: number
}

export async function getTopPool(address: string): Promise<PoolInfo | null> {
  const json = poolSchema.parse(await cgGet(poolsPath(address)))
  const top = json.data[0]
  if (!top) return null
  return {
    address: top.attributes.address,
    name: top.attributes.name ?? null,
    reserveInUsd: asNumber(top.attributes.reserve_in_usd) ?? 0,
    volumeH24Usd: asNumber(top.attributes.volume_usd?.h24) ?? 0,
  }
}

const searchSchema = z.object({
  data: z.array(
    z.object({
      attributes: z.object({
        name: z.string().nullable().optional(),
        reserve_in_usd: num.optional(),
        volume_usd: z.object({ h24: num.optional() }).nullable().optional(),
      }),
      relationships: z
        .object({
          base_token: z.object({ data: z.object({ id: z.string() }).nullable() }).optional(),
        })
        .optional(),
    }),
  ),
  included: z
    .array(
      z.object({
        id: z.string(),
        type: z.string(),
        attributes: z.object({
          address: z.string(),
          name: z.string().nullable().optional(),
          symbol: z.string().nullable().optional(),
          image_url: z.string().nullable().optional(),
        }),
      }),
    )
    .optional(),
})

export type TokenHit = {
  address: string
  symbol: string
  name: string
  imageUrl: string | null
  reserveInUsd: number
  volumeH24Usd: number
  poolName: string | null
}

export async function searchTokens(query: string): Promise<TokenHit[]> {
  const json = searchSchema.parse(await cgGet(searchPath(query)))
  return hitsFromPools(json.data, json.included ?? [])
}

export async function getTrending(): Promise<TokenHit[]> {
  const json = searchSchema.parse(await cgGet(trendingPath(), { ttl: CHART_TTL_MS }))
  return hitsFromPools(json.data, json.included ?? []).filter((hit) => passesLiquidity(hit.reserveInUsd, hit.volumeH24Usd))
}

function hitsFromPools(
  data: z.infer<typeof searchSchema>["data"],
  included: NonNullable<z.infer<typeof searchSchema>["included"]>,
): TokenHit[] {
  const tokens = new Map(included.filter((item) => item.type === "token").map((item) => [item.id, item.attributes]))
  const seen = new Set<string>()
  const hits: TokenHit[] = []
  for (const pool of data) {
    const id = pool.relationships?.base_token?.data?.id
    const token = id ? tokens.get(id) : undefined
    if (!token || seen.has(token.address)) continue
    seen.add(token.address)
    hits.push({
      address: token.address,
      symbol: token.symbol ?? "?",
      name: token.name ?? token.symbol ?? "token",
      imageUrl: token.image_url ?? null,
      reserveInUsd: asNumber(pool.attributes.reserve_in_usd) ?? 0,
      volumeH24Usd: asNumber(pool.attributes.volume_usd?.h24) ?? 0,
      poolName: pool.attributes.name ?? null,
    })
    if (hits.length >= 12) break
  }
  return hits
}

const ohlcvSchema = z.object({
  data: z.object({
    attributes: z.object({
      ohlcv_list: z.array(z.array(z.number()).min(6)),
    }),
  }),
})

function toCandles(json: unknown): Candle[] {
  const parsed = ohlcvSchema.parse(json)
  return parsed.data.attributes.ohlcv_list.map((row) => ({
    timestamp: row[0],
    open: row[1],
    high: row[2],
    low: row[3],
    close: row[4],
    volume: row[5],
  }))
}

export async function getHourlyChart(pool: string, token: string): Promise<Candle[]> {
  return toCandles(await cgGet(hourlyChartPath(pool, token), { ttl: CHART_TTL_MS }))
}

export async function getSettlementCandles(pool: string, token: string, settlesAtSec: number): Promise<Candle[]> {
  return toCandles(await cgGet(settlementCandlePath(pool, token, settlesAtSec)))
}

const FIXTURE_POOL = "FixPool1111111111111111111111111111111111"

function fixtureFor(path: string): unknown {
  if (path.startsWith("/onchain/simple/networks/solana/token_price/")) {
    const raw = path.split("/token_price/")[1]?.split("?")[0] ?? ""
    const addresses = decodeURIComponent(raw).split(",").filter(Boolean)
    const token_prices: Record<string, string> = {}
    const h24_price_change_percentage: Record<string, string> = {}
    const h24_volume_usd: Record<string, string> = {}
    for (const address of addresses) {
      const curated = CURATED_TOKENS.find((token) => token.address === address)
      const price = curated?.symbol === "SOL" || !curated ? 142.1834 : 1.25
      token_prices[address] = String(price)
      h24_price_change_percentage[address] = "1.2"
      h24_volume_usd[address] = "2500000"
    }
    return { data: { attributes: { token_prices, h24_price_change_percentage, h24_volume_usd } } }
  }
  if (path.includes("/ohlcv/minute")) {
    const before = Number(new URL(`https://x${path}`).searchParams.get("before_timestamp"))
    const start = Math.floor(before / 60) * 60
    return { data: { attributes: { ohlcv_list: [[start, 142.1, 143.4, 141.8, 143, 12]] } } }
  }
  if (path.includes("/ohlcv/hour")) {
    const end = Math.floor(Date.now() / 1000 / 3600) * 3600
    const list = Array.from({ length: 48 }, (_, index) => {
      const ts = end - (47 - index) * 3600
      const close = 140 + Math.sin(index / 4) * 2
      return [ts, close - 0.4, close + 0.6, close - 0.8, close, 1000]
    })
    return { data: { attributes: { ohlcv_list: list } } }
  }
  if (path.includes("/pools?")) {
    return {
      data: [
        {
          attributes: {
            address: FIXTURE_POOL,
            name: "SOL / USDC",
            reserve_in_usd: "2500000",
            volume_usd: { h24: "1800000" },
          },
        },
      ],
    }
  }
  if (path.startsWith("/onchain/networks/solana/tokens/") && !path.includes("/pools")) {
    const address = decodeURIComponent(path.split("/tokens/")[1]?.split("?")[0] ?? "")
    const curated = CURATED_TOKENS.find((token) => token.address === address)
    return {
      data: {
        attributes: {
          address,
          name: curated?.name ?? "Token",
          symbol: curated?.symbol ?? "TOK",
          image_url: null,
          price_usd: "142.1834",
        },
      },
    }
  }
  if (path.startsWith("/onchain/search/pools") || path.includes("trending_pools")) {
    const token = CURATED_TOKENS[0]
    return {
      data: [
        {
          attributes: { name: "SOL / USDC", reserve_in_usd: "2500000", volume_usd: { h24: "1800000" } },
          relationships: { base_token: { data: { id: `solana_${token.address}` } } },
        },
      ],
      included: [
        {
          id: `solana_${token.address}`,
          type: "token",
          attributes: { address: token.address, name: token.name, symbol: token.symbol, image_url: null },
        },
      ],
    }
  }
  throw new CoinGeckoError(`no fixture for ${path}`)
}
