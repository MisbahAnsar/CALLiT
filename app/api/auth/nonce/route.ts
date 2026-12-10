import { cookies } from "next/headers"
import { cookieOptions, jsonError } from "@/lib/http"
import { newNonce, NONCE_COOKIE, requestHost, signInMessage } from "@/lib/session"

export const runtime = "nodejs"

export async function GET(request: Request) {
  try {
    const nonce = newNonce()
    const jar = await cookies()
    jar.set(NONCE_COOKIE, nonce, cookieOptions(10 * 60))
    return Response.json({ message: signInMessage(requestHost(request), nonce) })
  } catch (error) {
    return jsonError(error)
  }
}
