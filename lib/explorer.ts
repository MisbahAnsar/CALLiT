export function explorerTxUrl(signature: string, cluster = process.env.NEXT_PUBLIC_SOLANA_CLUSTER ?? "devnet"): string {
  const base = `https://explorer.solana.com/tx/${signature}`
  if (cluster === "mainnet" || cluster === "mainnet-beta") return base
  return `${base}?cluster=${cluster === "testnet" ? "testnet" : "devnet"}`
}

export function appOrigin(fallback = "http://localhost:3000"): string {
  return (process.env.NEXT_PUBLIC_APP_URL || fallback).replace(/\/$/, "")
}
