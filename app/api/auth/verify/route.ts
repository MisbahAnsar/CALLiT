import { cookies } from "next/headers"
import { cookieOptions, jsonError, HttpError } from "@/lib/http"
import { canonicalWallet, NONCE_COOKIE, requestHost, SESSION_COOKIE, sessionSecret, signInMessage, signSession, verifyWalletSignature } from "@/lib/session"
import { now } from "@/lib/time"

export const runtime = "nodejs"

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { wallet?: string; signature?: string }
    if (!body.wallet || !body.signature) throw new HttpError("missing signature", 400)
    const jar = await cookies()
    const nonce = jar.get(NONCE_COOKIE)?.value
    if (!nonce) throw new HttpError("sign-in expired. try again.", 400)
    const wallet = canonicalWallet(body.wallet)
    const message = signInMessage(requestHost(request), nonce)
    if (!verifyWalletSignature(wallet, message, body.signature)) throw new HttpError("that signature did not match", 401)
    jar.set(SESSION_COOKIE, signSession(wallet, sessionSecret(), now().getTime()), cookieOptions(7 * 24 * 60 * 60))
    jar.delete(NONCE_COOKIE)
    return Response.json({ wallet })
  } catch (error) {
    return jsonError(error)
  }
}
