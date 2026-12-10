# callit escrow

Optional. The web app does not require this program. Pots stay hidden until `NEXT_PUBLIC_ESCROW_PROGRAM_ID` is set, and the UI must say "devnet only, test SOL, no real money".

The program is not deployed in this repository. Deploy it yourself to devnet, then put the program id in that env var. Do not use a mainnet key. The app refuses the fee payer and the settler key on mainnet.

## Intended instructions

- `create_room(room_id, stake_lamports, closes_at, settles_at, settler)`
- `join(commitment)` transfers the stake into the room vault, only before `closes_at`, once per wallet
- `settle(winners)` is callable only by the settler, only after `settles_at`, and splits the vault evenly. leftover lamports go to the first winner
- `refund()` can be called by anyone if the room is still unsettled 48 hours after `settles_at`, and returns each stake

## Build

Install Anchor, then from this directory:

```bash
anchor build
anchor test
anchor deploy --provider.cluster devnet
```

Copy the program id into `NEXT_PUBLIC_ESCROW_PROGRAM_ID` on the server and in the client env. `SETTLER_SECRET_KEY` is the base58 secret of the settler passed to `create_room`.
