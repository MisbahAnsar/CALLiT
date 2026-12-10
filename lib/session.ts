import { createHmac, randomBytes, timingSafeEqual } from "crypto"
import { PublicKey } from "@solana/web3.js"
import bs58 from "bs58"
import nacl from "tweetnacl"

export const SESSION_COOKIE = "callit_session"
export const NONCE_COOKIE = "callit_nonce"
const WEEK = 7 * 24 * 60 * 60 * 1000

export function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 16) {
    if (process.env.CALLIT_FIXTURES === "1") return "fixture-session-secret-not-for-production"
    throw new Error("SESSION_SECRET is not set")
  }
  return secret
}

export function signSession(wallet: string, secret: string, nowMs = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ w: wallet, exp: nowMs + WEEK })).toString("base64url")
  const sig = createHmac("sha256", secret).update(payload).digest("base64url")
  return `${payload}.${sig}`
}

export function readSessionToken(token: string, secret: string, nowMs = Date.now()): string | null {
  const [payload, sig] = token.split(".")
  if (!payload || !sig) return null
  const expected = createHmac("sha256", secret).update(payload).digest("base64url")
  const left = Buffer.from(sig)
  const right = Buffer.from(expected)
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as { w?: unknown; exp?: unknown }
    if (typeof data.w !== "string" || typeof data.exp !== "number" || data.exp < nowMs) return null
    return data.w
  } catch {
    return null
  }
}

export function newNonce(): string {
  return randomBytes(16).toString("hex")
}

export function signInMessage(domain: string, nonce: string): string {
  return `callit sign-in\n\ndomain: ${domain}\nnonce: ${nonce}\n\nthis does not spend sol.`
}

export function requestHost(request: Request): string {
  return (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "localhost").split(":")[0]
}

export function canonicalWallet(value: string): string {
  return new PublicKey(value).toBase58()
}

export function verifyWalletSignature(wallet: string, message: string, signature: string): boolean {
  try {
    const key = new PublicKey(wallet)
    const sig = bs58.decode(signature)
    if (sig.length !== 64) return false
    return nacl.sign.detached.verify(new TextEncoder().encode(message), sig, key.toBytes())
  } catch {
    return false
  }
}
