import { jsonError, viewerWallet } from "@/lib/http"

export const runtime = "nodejs"

export async function GET() {
  try {
    return Response.json({ wallet: await viewerWallet() })
  } catch (error) {
    return jsonError(error)
  }
}
