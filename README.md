# call it

guess the price. closest wins.

Friends open a room, pick a Solana token, and each seal one USD guess. At a set time, the CoinGecko 1-minute candle decides. The closest call wins. Practice needs no wallet.

## Setup

```bash
pnpm install
cp .env.example .env
# fill .env from the placeholders. never commit it.
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open http://localhost:3000.

The app expects Postgres (`DATABASE_URL`). Migrations live in `drizzle/0000_init.sql` and are applied by `pnpm db:migrate`. `pnpm db:seed` checks the connection and prints the curated token list. It does not insert rooms.

## Environment

Copy `.env.example`. Every secret is read from the environment. None are hardcoded.

| Name | Where | Purpose |
| --- | --- | --- |
| `COINGECKO_API_KEY` | server | CoinGecko key, sent only as a header |
| `COINGECKO_API_TIER` | server | `demo` or `pro` |
| `DATABASE_URL` | server | Postgres, Neon or local |
| `SOLANA_RPC_URL` | server | RPC used to send and confirm memos |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | browser | RPC for the wallet adapter |
| `NEXT_PUBLIC_SOLANA_CLUSTER` | both | `devnet` by default |
| `FEE_PAYER_SECRET_KEY` | server | base58 devnet keypair that pays memo fees |
| `SETTLER_SECRET_KEY` | server | reserved for the optional escrow settler |
| `NEXT_PUBLIC_ESCROW_PROGRAM_ID` | browser | leave empty to keep pots off |
| `SESSION_SECRET` | server | signs the httpOnly session cookie |
| `CRON_SECRET` | server | bearer token for `/api/cron/settle` |
| `NEXT_PUBLIC_APP_URL` | both | public origin, used for share cards |

`FEE_PAYER_SECRET_KEY` and `SETTLER_SECRET_KEY` are refused if the cluster is mainnet.

## Tests

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
```

Unit tests mock CoinGecko with fixtures in `tests/fixtures` and never call the network. Playwright runs the practice flow and a two-wallet room flow against a local Postgres database and an in-process mocked chain (`CALLIT_FIXTURES=1`). That flag is for tests only.

## How CoinGecko API is used

All calls are server-side, in `lib/coingecko.ts`. The key is sent as `x-cg-demo-api-key` or `x-cg-pro-api-key` and never in the query string. Timeouts are 8 seconds. 429 and 5xx responses retry with backoff. Live prices are cached for 30 seconds. Charts are cached for 5 minutes. Responses are checked with zod.

| Endpoint | Why |
| --- | --- |
| `GET /onchain/search/pools?query=&network=solana` | search any Solana token when creating a room |
| `GET /onchain/networks/solana/tokens/{address}` | name, symbol, and image for the picked token |
| `GET /onchain/networks/solana/tokens/{address}/pools?sort=h24_volume_usd_liquidity_desc` | lock the top pool. it must have `reserve_in_usd >= 100000` and `volume_usd.h24 >= 50000` |
| `GET /onchain/simple/networks/solana/token_price/{addresses}` | live price, 24h change, and 24h volume on the guess screen and in the lobby |
| `GET /onchain/networks/solana/pools/{pool}/ohlcv/hour` | 7-day hourly chart |
| `GET /onchain/networks/solana/trending_pools` | "hot right now" suggestions |
| `GET /onchain/networks/solana/pools/{pool}/ohlcv/minute` | the settlement candle. `aggregate=1`, `before_timestamp=settles_at-1`, `limit=1`, `currency=usd`, `token={address}`, `include_empty_intervals=true`. the candle timestamp must equal `settles_at-60` |

The pool address is stored on the room and never swapped. "Data by CoinGecko" and the CoinGecko logo link to coingecko.com wherever that data is shown.

## How Solana is used

Cluster comes from `NEXT_PUBLIC_SOLANA_CLUSTER` and defaults to devnet.

Sign-in is a signed message containing a nonce and the domain. The session is an httpOnly cookie signed with `SESSION_SECRET`. Phantom, Solflare, and Backpack are supported.

A guess is sealed as `commitment = sha256(roomId | walletAddress | guessScaled | salt)` where `guessScaled = round(guess * 1e8)`. The player signs one Memo program instruction, `callit:v1:<roomId>:<commitmentHex>`. The server is the fee payer, co-signs, and sends, so the player needs no SOL. The guess and salt go to the server over HTTPS and stay private until `closes_at`. The server only stores a guess whose recomputed commitment matches a confirmed memo from that wallet.

After close, every guess, salt, and signature is public. Verify recomputes the hash in the browser and links the Solana explorer.

Optional pots are off unless `NEXT_PUBLIC_ESCROW_PROGRAM_ID` is set. They are labeled "devnet only, test SOL, no real money". The program itself is not in this commit. `programs/README.md` is the deploy note for the devnet escrow: create, join, settle, and refund. Pots stay hidden until a devnet program id is set. No program id is committed.

## Fairness

Commit-reveal: the memo is onchain before the deadline, so a published guess cannot be edited after the price is known. Other players are not shown the numbers before `closes_at`. After close, anyone can recompute `sha256(roomId|wallet|guessScaled|salt)` and match the memo.

Settlement rule: the price is the close of the 1-minute candle that ends at `settles_at`, for the room's stored pool. Settlement runs only once `now >= settles_at + 120s`. A missing or wrong-timestamp candle is retried. If it is still missing 6 hours later, the room is cancelled and nobody scores. The raw candle is stored and shown as evidence. Running settlement twice returns the stored result.

Trust model, stated plainly: the server stores guesses in order to reveal them, so the operator can see sealed numbers. A dishonest operator could submit their own guess before close. The memo stops them from changing a guess after the candle lands, and stops other players from reading numbers early. It does not make the operator blind. The settler is this server. The ranking formula is fixed and idempotent, and the candle evidence is public so the price can be checked against CoinGecko. An optional onchain pot would still trust the settler key to name winners. That is why pots are devnet-only and off by default.

## Screenshots

![landing](docs/landing.png)

![reveal](docs/reveal.png)

![practice](docs/practice.png)

![how it works](docs/how-it-works.png)

## Live

The live URL is added here once the Vercel project is connected and the env vars from `.env.example` are set.

## Demo

A 3-minute storyboard is in [demo-script.md](demo-script.md).
