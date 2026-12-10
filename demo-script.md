# Demo storyboard

About 3 minutes. Record on a phone-width window and a desktop window. Sound can stay off.

## 0:00 landing

Open the site. Read the line "guess the price. closest wins." Let the sample reveal play: markers, the price line, the winner pulse. Point at "Data by CoinGecko".

## 0:25 practice

Click "practice now". Type a name. Pick SOL. Pick 5 minutes. Show the live price, the 24h change, and the 7-day chart. Drag the dial, then type an exact number. Seal it. Say that this round is off-chain and needs no wallet.

If the candle is not due yet, say it settles two minutes after the 5-minute mark, then cut to a round that has already settled. Show the error, the score, and the streak.

## 1:10 create a room

Connect a wallet. Sign the free message. Say that guessing needs no SOL, because the server pays the memo fee. Pick SOL, or search a token and show a thin token being refused. Choose "tonight". Create the room. Copy the invite link. Show the share card.

## 1:40 two guesses

On wallet A, seal a number. Switch to wallet B, open `/r/<code>`, and seal a different number. Show the count of calls, and that the other number is not visible.

## 2:05 sealed

After the deadline, refresh. Both numbers, salts, and signatures are public. Click verify. Show the recomputed hash and the explorer link.

## 2:25 settlement and reveal

Open the room after the settle time plus two minutes. Let the reveal play: markers, the real price, the winner pulse, the results table with error and points. Read the evidence line, including the candle window and "data by CoinGecko".

## 2:45 leaderboard

Open the board. Show wallet, total points, rooms played, and best error.

## If a pot is configured

Only if `NEXT_PUBLIC_ESCROW_PROGRAM_ID` is set. Say "devnet only, test SOL, no real money" out loud before showing a stake.
