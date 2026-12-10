export const MEMO_PREFIX = "callit:v1"

export function normalizeSalt(saltHex: string): string {
  const salt = saltHex.trim().toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(salt)) {
    throw new Error("salt must be 32 bytes of hex")
  }
  return salt
}

export function commitmentPayload(
  roomId: string,
  walletAddress: string,
  guessScaled: string,
  saltHex: string,
): string {
  return `${roomId}|${walletAddress}|${guessScaled}|${normalizeSalt(saltHex)}`
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("")
}

export async function commitmentHex(
  roomId: string,
  walletAddress: string,
  guessScaled: string,
  saltHex: string,
): Promise<string> {
  return sha256Hex(commitmentPayload(roomId, walletAddress, guessScaled, saltHex))
}

export function memoText(roomId: string, commitment: string): string {
  return `${MEMO_PREFIX}:${roomId}:${commitment}`
}

export function randomSalt(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("")
}

export function parseMemo(text: string): { roomId: string; commitment: string } | null {
  const match = /^callit:v1:([^:]+):([0-9a-f]{64})$/i.exec(text.trim())
  if (!match) return null
  return { roomId: match[1], commitment: match[2].toLowerCase() }
}
