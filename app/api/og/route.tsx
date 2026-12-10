import { ImageResponse } from "next/og"

export const runtime = "nodejs"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get("symbol") ?? "SOL"
  const guess = searchParams.get("guess")
  const error = searchParams.get("error")
  const title = guess ? `i called ${symbol} at ${guess}.` : `guess ${symbol}.`
  const sub = error ? `${error} off. can you beat me?` : "closest wins."
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f4f0e8",
          color: "#1b2430",
          padding: 72,
          fontSize: 42,
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 4 }}>CALL IT</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 76, lineHeight: 1 }}>
          <div>{title}</div>
          <div>{sub}</div>
        </div>
        <div style={{ fontSize: 24 }}>data by coingecko</div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
