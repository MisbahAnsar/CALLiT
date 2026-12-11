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

## Environment variables

Every name in this section is listed in [`.env.example`](.env.example). The values in that file are placeholders only. Do not commit a filled-in `.env`. The app reads each one from the environment and hardcodes none of them.

On Vercel, the project is `callit`. Set the secrets there for Production, Preview, and Development. The one exception is `DATABASE_URL`: that value is written by the Neon Postgres integration on the same project. Do not paste a database URL into git, into `.env.example`, or into chat.

Locally, after the project is linked, `vercel env pull .env.local` copies the Vercel values. Next.js loads that file. `pnpm db:migrate` does not, so pass `DATABASE_URL` into that command from the pulled file.

`FEE_PAYER_SECRET_KEY` and `SETTLER_SECRET_KEY` are refused if `NEXT_PUBLIC_SOLANA_CLUSTER` is mainnet.

### `COINGECKO_API_KEY`

From the CoinGecko developer dashboard: [coingecko.com/en/developers/dashboard](https://www.coingecko.com/en/developers/dashboard). A Demo key and a Pro key are different credentials. Server only. The client in `lib/coingecko.ts` sends it as `x-cg-demo-api-key` or `x-cg-pro-api-key`, never in the query string, and never under a `NEXT_PUBLIC_` name. This is already set on the Vercel project for production and preview.

### `COINGECKO_API_TIER`

You set this to match the key above. `demo` uses `https://api.coingecko.com/api/v3`. `pro` (Analyst and above) uses `https://pro-api.coingecko.com/api/v3`. It is not issued by CoinGecko as a separate secret. It is the plan name you type, and `.env.example` shows `demo`. Already set on the Vercel project next to the key.

### `DATABASE_URL`

Comes only from Vercel. The Neon Postgres integration on the `callit` project injects it. The store is named `callit`, on Neon's free plan, and is connected to production, preview, and development. The app uses it in `lib/db/index.ts`. `pnpm db:migrate` runs `drizzle/0000_init.sql` against it. The line in `.env.example` is a local Postgres placeholder for someone who is not using that integration. Do not replace the Vercel value with a hand-copied string.

### `SOLANA_RPC_URL`

The server RPC used to build, send, and confirm memo transactions. `.env.example` uses the public devnet endpoint `https://api.devnet.solana.com`, which needs no account. A dedicated endpoint, if you want one, comes from that provider's dashboard (Helius, QuickNode, Triton, or similar). Server only. Do not put a provider secret in a public variable.

### `NEXT_PUBLIC_SOLANA_RPC_URL`

The same cluster, for the wallet adapter in the browser. `.env.example` uses the public devnet URL. Because of the `NEXT_PUBLIC_` prefix, this value is visible in the client bundle. Use a URL you are willing to publish.

### `NEXT_PUBLIC_SOLANA_CLUSTER`

`devnet`, `testnet`, or `mainnet-beta`. `.env.example` sets `devnet`. This is a label, not a credential. The fee payer and settler keys are refused on mainnet.

### `FEE_PAYER_SECRET_KEY`

A devnet keypair secret, encoded as a base58 string. Generate it with `solana-keygen new`, or export an existing devnet wallet. Fund that address with a little devnet SOL from [faucet.solana.com](https://faucet.solana.com). The server co-signs memo transactions with this key so a player needs no SOL. Server only. Never commit it.

### `SETTLER_SECRET_KEY`

A second devnet keypair, created the same way. It is only used if the optional escrow program is deployed and a pot is turned on. While `NEXT_PUBLIC_ESCROW_PROGRAM_ID` is empty, the app does not read it. Server only. Refused on mainnet.

### `NEXT_PUBLIC_ESCROW_PROGRAM_ID`

The program id printed by `anchor deploy --provider.cluster devnet`. `.env.example` leaves it empty, which keeps pots hidden. The id is public. Set it on Vercel only after that deploy.

### `SESSION_SECRET`

Not from a third party. Generate a long random string, for example `openssl rand -base64 32`. It signs the httpOnly sign-in cookie. Server only.

### `CRON_SECRET`

Another random string, generated the same way. Vercel Cron calls `/api/cron/settle` with `Authorization: Bearer <CRON_SECRET>` when this variable is set on the project. The daily schedule is in `vercel.json`. Server only.

### `NEXT_PUBLIC_APP_URL`

The public origin of this site, with no trailing slash. `.env.example` uses `http://localhost:3000` for local dev. On Vercel, set it to the production origin, `https://callit-mauve.vercel.app`, unless a custom domain replaces that. Share cards and the join blink use it. It is public.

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

https://callit-mauve.vercel.app

Rooms and practice need `DATABASE_URL` from the Vercel Neon integration, plus the other variables in `.env.example`, before they can save anything. The landing page does not.

## Demo

A 3-minute storyboard is in [demo-script.md](demo-script.md).
