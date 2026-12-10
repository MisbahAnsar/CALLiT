"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { ConnectionProvider, useWallet, WalletProvider } from "@solana/wallet-adapter-react"
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom"
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare"
import { BackpackWalletAdapter } from "@solana/wallet-adapter-backpack"
import { Keypair, Transaction } from "@solana/web3.js"
import bs58 from "bs58"
import nacl from "tweetnacl"
import { shortWallet } from "@/lib/format"

const FIXTURES = process.env.NEXT_PUBLIC_CALLIT_FIXTURES === "1"
const endpoint = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com"

function testKey(seed: number) {
  const bytes = new Uint8Array(32)
  bytes.fill(seed)
  return Keypair.fromSeed(bytes)
}

const TEST_WALLETS = {
  a: testKey(11),
  b: testKey(22),
}

type Api = {
  wallet: string | null
  busy: boolean
  error: string | null
  connect: (name: "Phantom" | "Solflare" | "Backpack") => Promise<void>
  connectTest: (which: "a" | "b") => Promise<void>
  disconnect: () => Promise<void>
  signTransaction: (tx: Transaction) => Promise<Transaction>
  fixtures: boolean
}

const WalletApi = createContext<Api | null>(null)

export function useCallitWallet() {
  const api = useContext(WalletApi)
  if (!api) throw new Error("wallet missing")
  return api
}

export function AppWallet({ children }: { children: React.ReactNode }) {
  const wallets = useMemo(() => [new PhantomWalletAdapter(), new SolflareWalletAdapter(), new BackpackWalletAdapter()], [])
  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect>
        <Bridge>{children}</Bridge>
      </WalletProvider>
    </ConnectionProvider>
  )
}

function Bridge({ children }: { children: React.ReactNode }) {
  const adapter = useWallet()
  const [test, setTest] = useState<Keypair | null>(null)
  const [wallet, setWallet] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let stop = false
    fetch("/api/auth/session")
      .then((res) => res.json())
      .then((body: { wallet?: string | null }) => {
        if (!stop) setWallet(body.wallet ?? null)
      })
      .catch(() => undefined)
    return () => {
      stop = true
    }
  }, [])

  async function signIn(address: string, sign: (message: Uint8Array) => Promise<Uint8Array>) {
    const nonce = await fetch("/api/auth/nonce").then((res) => res.json())
    const message = new TextEncoder().encode(nonce.message as string)
    const signature = bs58.encode(await sign(message))
    const verified = await fetch("/api/auth/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ wallet: address, signature }),
    })
    const body = await verified.json()
    if (!verified.ok) throw new Error(body.error ?? "sign-in failed")
    setWallet(body.wallet)
  }

  async function connect(name: "Phantom" | "Solflare" | "Backpack") {
    setBusy(true)
    setError(null)
    try {
      const found = adapter.wallets.find((item) => item.adapter.name === name)
      if (!found) throw new Error(`open ${name} first`)
      adapter.select(found.adapter.name)
      await adapter.connect()
      const key = adapter.publicKey
      if (!key || !adapter.signMessage) throw new Error("that wallet cannot sign a message")
      await signIn(key.toBase58(), (message) => adapter.signMessage!(message))
      setTest(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "could not connect")
    } finally {
      setBusy(false)
    }
  }

  async function connectTest(which: "a" | "b") {
    if (!FIXTURES) return
    setBusy(true)
    setError(null)
    try {
      const key = TEST_WALLETS[which]
      setTest(key)
      await signIn(key.publicKey.toBase58(), async (message) => nacl.sign.detached(message, key.secretKey))
    } catch (err) {
      setError(err instanceof Error ? err.message : "could not connect")
    } finally {
      setBusy(false)
    }
  }

  async function disconnect() {
    await fetch("/api/auth/logout", { method: "POST" })
    setWallet(null)
    setTest(null)
    if (adapter.connected) await adapter.disconnect()
  }

  async function signTransaction(tx: Transaction) {
    if (test) {
      tx.partialSign(test)
      return tx
    }
    if (!adapter.signTransaction) throw new Error("connect a wallet that can sign")
    return adapter.signTransaction(tx)
  }

  return (
    <WalletApi.Provider value={{ wallet, busy, error, connect, connectTest, disconnect, signTransaction, fixtures: FIXTURES }}>
      {children}
    </WalletApi.Provider>
  )
}

export function WalletButton() {
  const api = useCallitWallet()
  const [open, setOpen] = useState(false)
  if (api.wallet) {
    return (
      <button className="btn btn-ghost" data-testid="wallet-connected" onClick={() => api.disconnect()} type="button">
        {shortWallet(api.wallet)}
      </button>
    )
  }
  return (
    <div className="relative">
      <button className="btn btn-primary" type="button" onClick={() => setOpen((value) => !value)} data-testid="connect-wallet">
        {api.busy ? "connecting" : "connect"}
      </button>
      {open && (
        <div className="card absolute right-0 z-20 mt-2 w-56 space-y-2 p-3">
          {(["Phantom", "Solflare", "Backpack"] as const).map((name) => (
            <button key={name} className="btn btn-ghost w-full" type="button" onClick={() => api.connect(name).then(() => setOpen(false))}>
              {name}
            </button>
          ))}
          {api.fixtures && (
            <>
              <button className="btn btn-mint w-full" type="button" data-testid="test-wallet-a" onClick={() => api.connectTest("a").then(() => setOpen(false))}>
                test wallet a
              </button>
              <button className="btn btn-mint w-full" type="button" data-testid="test-wallet-b" onClick={() => api.connectTest("b").then(() => setOpen(false))}>
                test wallet b
              </button>
            </>
          )}
          {api.error && <p className="text-sm text-muted">{api.error}</p>}
          <p className="text-xs leading-5 text-muted">signing in is a free message. guessing needs no sol.</p>
        </div>
      )}
    </div>
  )
}
