import "server-only"
import { Connection, Keypair, PublicKey, Transaction, TransactionInstruction } from "@solana/web3.js"
import bs58 from "bs58"
import nacl from "tweetnacl"
import { memoText } from "./commitment"

export const MEMO_PROGRAM_ID = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr")

const ledger = new Map<string, Buffer>()
let fixturePayer: Keypair | null = null

export function clusterName(): "devnet" | "testnet" | "mainnet-beta" {
  const value = (process.env.NEXT_PUBLIC_SOLANA_CLUSTER ?? "devnet").toLowerCase()
  if (value === "mainnet" || value === "mainnet-beta") return "mainnet-beta"
  if (value === "testnet") return "testnet"
  return "devnet"
}

export function assertFeePayerAllowed(): void {
  if (clusterName() === "mainnet-beta") {
    throw new Error("the fee payer is refused on mainnet")
  }
}

export function loadFeePayer(): Keypair {
  assertFeePayerAllowed()
  const secret = process.env.FEE_PAYER_SECRET_KEY
  if (!secret) {
    if (process.env.CALLIT_FIXTURES === "1") {
      fixturePayer ??= Keypair.generate()
      return fixturePayer
    }
    throw new Error("FEE_PAYER_SECRET_KEY is not set")
  }
  return Keypair.fromSecretKey(bs58.decode(secret))
}

export function rpcUrl(): string {
  return process.env.SOLANA_RPC_URL || process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com"
}

export function buildGuessTransaction(input: {
  feePayer: PublicKey
  player: PublicKey
  blockhash: string
  roomId: string
  commitment: string
}): Transaction {
  const tx = new Transaction()
  tx.feePayer = input.feePayer
  tx.recentBlockhash = input.blockhash
  tx.add(
    new TransactionInstruction({
      programId: MEMO_PROGRAM_ID,
      keys: [{ pubkey: input.player, isSigner: true, isWritable: false }],
      data: Buffer.from(memoText(input.roomId, input.commitment), "utf8"),
    }),
  )
  return tx
}

export function hasValidPlayerSignature(tx: Transaction, player: PublicKey): boolean {
  const entry = tx.signatures.find((item) => item.publicKey.equals(player))
  if (!entry?.signature) return false
  return nacl.sign.detached.verify(tx.serializeMessage(), entry.signature, player.toBytes())
}

export function readMemoFromTransaction(tx: Transaction): string | null {
  for (const ix of tx.instructions) {
    if (ix.programId.equals(MEMO_PROGRAM_ID)) return Buffer.from(ix.data).toString("utf8")
  }
  return null
}

export async function freshBlockhash(): Promise<string> {
  if (process.env.CALLIT_FIXTURES === "1") return bs58.encode(Buffer.alloc(32, 7))
  const connection = new Connection(rpcUrl(), "confirmed")
  const latest = await connection.getLatestBlockhash("confirmed")
  return latest.blockhash
}

export function serializeTx(tx: Transaction): string {
  return Buffer.from(tx.serialize({ requireAllSignatures: false, verifySignatures: false })).toString("base64")
}

type ConfirmedMemo = { memo: string; signers: string[] }

export async function readConfirmedMemo(signature: string): Promise<ConfirmedMemo | null> {
  if (process.env.CALLIT_FIXTURES === "1") {
    const raw = ledger.get(signature)
    if (!raw) return null
    const tx = Transaction.from(raw)
    const memo = readMemoFromTransaction(tx)
    if (!memo) return null
    return { memo, signers: tx.signatures.filter((item) => item.signature).map((item) => item.publicKey.toBase58()) }
  }
  const connection = new Connection(rpcUrl(), "confirmed")
  const tx = await connection.getParsedTransaction(signature, { commitment: "confirmed", maxSupportedTransactionVersion: 0 })
  if (!tx) return null
  let memo: string | null = null
  for (const ix of tx.transaction.message.instructions) {
    if ("parsed" in ix && (ix.program === "spl-memo" || ix.programId.toBase58() === MEMO_PROGRAM_ID.toBase58())) {
      memo = typeof ix.parsed === "string" ? ix.parsed : null
    } else if (!("parsed" in ix) && ix.programId.toBase58() === MEMO_PROGRAM_ID.toBase58()) {
      memo = Buffer.from(ix.data, "base64").toString("utf8")
    }
  }
  if (!memo) return null
  const signers = tx.transaction.message.accountKeys.filter((key) => key.signer).map((key) => key.pubkey.toBase58())
  return { memo, signers }
}

export async function confirmGuessTransaction(signed: Buffer, expectedMemo: string, player: PublicKey): Promise<string> {
  const payer = loadFeePayer()
  const tx = Transaction.from(signed)
  const memo = readMemoFromTransaction(tx)
  if (memo !== expectedMemo) throw new Error("memo does not match the guess")
  if (!tx.feePayer?.equals(payer.publicKey)) throw new Error("unexpected fee payer")
  if (!hasValidPlayerSignature(tx, player)) throw new Error("player signature is missing")
  if (!tx.signatures.some((item) => item.publicKey.equals(payer.publicKey) && item.signature)) tx.partialSign(payer)
  const raw = tx.serialize()
  const signature = bs58.encode(tx.signature ?? tx.signatures[0].signature ?? new Uint8Array())

  if (process.env.CALLIT_FIXTURES === "1") {
    ledger.set(signature, raw)
    const confirmed = await readConfirmedMemo(signature)
    if (!confirmed || confirmed.memo !== expectedMemo || !confirmed.signers.includes(player.toBase58())) {
      throw new Error("confirmed memo does not match")
    }
    return signature
  }

  const connection = new Connection(rpcUrl(), "confirmed")
  const sig = await connection.sendRawTransaction(raw)
  const result = await connection.confirmTransaction(sig, "confirmed")
  if (result.value.err) throw new Error("transaction failed onchain")
  const confirmed = await readConfirmedMemo(sig)
  if (!confirmed || confirmed.memo !== expectedMemo || !confirmed.signers.includes(player.toBase58())) {
    throw new Error("confirmed memo does not match")
  }
  return sig
}

export function resetFixtureLedger(): void {
  ledger.clear()
}
