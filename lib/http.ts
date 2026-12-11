import { cookies } from "next/headers"
import { GuessError } from "./guess"
import { LiquidityError } from "./liquidity"
import { CoinGeckoError } from "./coingecko"
import { readSessionToken, SESSION_COOKIE, sessionSecret } from "./session"
import { now } from "./time"

export class HttpError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = "HttpError"
    this.status = status
  }
}

export function jsonError(error: unknown): Response {
  if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status })
  if (error instanceof GuessError || error instanceof LiquidityError) {
    return Response.json({ error: error.message }, { status: 400 })
  }
  if (error instanceof CoinGeckoError) {
    console.error(error.message)
    const status = error.message.includes("not set") ? 503 : 502
    return Response.json({ error: "price data is unavailable right now" }, { status })
  }
  if (error instanceof Error && /fee payer|SESSION_SECRET|DATABASE_URL/.test(error.message)) {
    return Response.json({ error: error.message }, { status: 503 })
  }
  console.error(error instanceof Error ? error.message : "request failed")
  return Response.json({ error: "something went wrong" }, { status: 500 })
}

export async function viewerWallet(): Promise<string | null> {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (!token) return null
  try {
    return readSessionToken(token, sessionSecret(), now().getTime())
  } catch {
    return null
  }
}

export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  }
}

export function cleanSymbol(value: string): string {
  const cleaned = value.replace(/[^A-Za-z0-9]/g, "").slice(0, 12)
  return cleaned || "TOKEN"
}

export function safeImage(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    return parsed.protocol === "https:" ? parsed.toString() : null
  } catch {
    return null
  }
}

export function assertGuestId(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f-]{36}$/i.test(value)) throw new HttpError("missing guest", 400)
  return value.toLowerCase()
}

export function assertName(value: unknown): string {
  if (typeof value !== "string") throw new HttpError("add a name", 400)
  const name = value.trim().slice(0, 24)
  if (name.length < 1) throw new HttpError("add a name", 400)
  return name
}
