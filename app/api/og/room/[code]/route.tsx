import { ImageResponse } from "next/og"
import { getRoomBundle } from "@/lib/db/queries"

export const runtime = "nodejs"

export async function GET(_request: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params
  const bundle = await getRoomBundle(code).catch(() => null)
  const symbol = bundle?.room.tokenSymbol ?? "SOL"
  const when = bundle ? new Date(bundle.room.closesAt).toISOString().slice(0, 16).replace("T", " ") : ""
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#eef6fb",
          color: "#1b2430",
          padding: 72,
        }}
      >
        <div style={{ fontSize: 28 }}>call it · room {code}</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 78, lineHeight: 1 }}>
          <div>guess {symbol}.</div>
          <div>closest wins.</div>
        </div>
        <div style={{ fontSize: 28 }}>{when ? `guesses close ${when} utc` : "bring a number"}</div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
