# Live demo runbook

Five minutes, live on QIE Mainnet, for demo week (1 to 5 Dec). Every step has a fallback, so nothing that breaks costs more than ten seconds. Refreshed on 30 Nov 2026.

Production is frozen once the submission is in. Nothing here involves deploying or changing configuration, except topping up the relayer, which is a plain transfer. If something is broken during demo week, we demo around it and say so.

Demo slot and format: `[[FILL: date, time with time zone, and whether it is in person or a video call]]`

## What is live

| Thing | Where | Facts |
|---|---|---|
| Deck | https://showmark.vercel.app/deck | Ten slides, arrow keys and a clicker move between them, slide 3 shows the live Judges' desk code |
| Judges' desk | https://showmark.vercel.app/judges | Mainnet event `[[FILL AFTER MAINNET: Judges' desk event id from scripts/judges-desk.sh 1990]]`, open until 13 Dec, capacity 500, pass age 120 s, door key held on the server, so no laptop has to stay open |
| Judges' desk pool | Sponsor console `/sponsor/[[FILL AFTER MAINNET: campaign id]]` | Team-funded, 0.05 QIE per check-in, 80 percent of the amount after the 1 percent fee to the attendee, fixed token pricing, no QIE ID needed, mode 1 (D-017) |
| Traction | https://showmark.vercel.app/traction | Read from the chain; shows zeros honestly where there is nothing yet |
| Relayer | `0xAaca310b66413Ebbf240b59dFE75Fb873d903660` | Pays every attendee's gas |

## Roles

| Role | Who | Job |
|---|---|---|
| Presenter | `[[FILL: name]]` | Talks and drives laptop A with the deck |
| Operator | `[[FILL: name]]` | Checks in live on phone A, mirrored to the screen |
| Backup | `[[FILL: name]]` | Holds the fallback tabs, the hotspot and the clock, and watches the chat if remote |

## Kit

- Laptop A: the deck, plus tabs already open: `/judges`, the sponsor console for the Judges' desk pool (signed in), `/traction`, a mainnet settlement from the Judges' desk on mainnet.qie.digital, and the QIE Wallet extension with a pass that is already linked and has a small claimable balance (linking on a phone needs WalletConnect, which is not built yet, so withdrawal is shown on the laptop).
- Laptop B or a tablet: a second tab of `/judges` as the spare door. Because the door key is on the server, any browser can show it.
- Phone A (operator): mid-range Android, fresh browser profile, camera permission already granted, screen mirroring set up (`[[FILL: chosen method, for example USB mirroring or a webcam on the phone]]`).
- Phone B (backup): a second phone that has checked in at the Judges' desk before, to show a passport if phone A fails.
- A phone hotspot on mobile data, separate from the venue Wi-Fi.
- Adapters and chargers for everything.
- Offline on laptop A and a USB stick: the deck as a PDF, the demo video, its check-in and settlement clips, and screenshots of `/traction` and key transactions from `docs/EVIDENCE.md`.
- A printed card with `showmark.vercel.app/judges` to hand to judges in the room.

## Checks

### The day before

- [ ] `/judges` shows a rotating code and the live count on chain 1990.
- [ ] The Judges' desk pool has room for every judge plus spare: balance `[[FILL: check on the day]]` QIE, which pays one check-in per 0.05 QIE.
- [ ] Relayer balance is well above 5 QIE.
- [ ] Laptop A's linked pass has a claimable balance above zero.
- [ ] A timed dry run of all five minutes on the production URL, with one fallback rehearsed per step.

### 60 minutes before

- [ ] Charge everything. Turn off sleep, screen lock, notifications and updates.
- [ ] The backup checks in once at the Judges' desk from their own phone, if they have not before, and confirms the stamp and the payout.
- [ ] `/traction` loads and matches the deck.

### 15 minutes before

- [ ] Sign in to the sponsor console again. Sessions end after 15 minutes without activity, so refresh it 2 minutes before going on.
- [ ] Phone A: fresh profile, brightness up, mirroring on, hotspot tested.
- [ ] Projector at native resolution; the code is readable from the back row.

## Run of show

| Time | Step | Show | Say (in your own words) | Success looks like | If it fails |
|---|---|---|---|---|---|
| 0:00 to 0:30 | 1. Problem and primitive | Slides 1 and 2 | Sponsors pay for headcounts nobody can check. Showmark pays only for people at the door and refunds the rest. | Judges listening, not reading | Projector dead: see "Projector". No live dependency here. |
| 0:30 to 1:45 | 2. Live check-in | Slide 3 with the live code. Operator scans with phone A | Scan it now with your own phone. Each tick of the count is a mainnet transaction. | Stamp on phone A in about 8 seconds, the count goes up, judges' phones show stamps | Code blank on the slide: switch to the `/judges` tab. Phone A fails: phone B, or a judge's phone. Slow: narrate the pending stamp. All else fails: play the check-in clip, then open a real check-in on the explorer. |
| 1:45 to 2:30 | 3. Follow the money | Tap the transaction link on phone A's stamp, then the sponsor console | Here is the payout from escrow: the attendee's share, the organizer's share and our 1 percent fee, and here is what the sponsor can take back. | The explorer shows the `Settled` log | Explorer slow: the pre-opened settlement tab. Explorer down: screenshot. Console asks to sign in: the report at `/sponsor/[campaignId]/report`. |
| 2:30 to 3:15 | 4. Passport and wallet | Phone A's new passport, then laptop A: linked QIE Wallet and "Withdraw" | Guests start with no wallet. When they want the money they link QIE Wallet once and withdraw. Linking from a phone through WalletConnect is next. | Withdrawal confirmed | See "Wallet fails". Skip the live withdrawal and open the last `Withdrawn` transaction on the explorer. |
| 3:15 to 3:50 | 5. Traction and integrations | `/traction`, then slide 5 | Every number here is read from the chain. We have no outside users yet, and the page says so; these check-ins are ours and yours. | Numbers load | Live read fails: the screenshot with its timestamp. |
| 3:50 to 4:30 | 6. Business and security | Slides 7 and 8 | A 1 percent fee, only on real people. Four audit rounds, 238 tests, and the limits we name ourselves. | Questions about limits, which is good | No live dependency. |
| 4:30 to 5:00 | 7. Roadmap, team, close | Slides 9 and 10, then back to slide 3 | Four milestones in 90 days, each with an on-chain number. The desk stays open until the 13th. | The code back on screen for questions | No live dependency. |

## Fallback playbooks

### Wallet fails

1. Check-in never needs a wallet, so step 2 is unaffected. Say so.
2. If QIE Wallet is locked, open it and enter its password. If it is on the wrong network, accept the switch to QIE Mainnet.
3. If it still does not connect within ten seconds, stop trying on stage and open the last withdrawal from that pass on the explorer.
4. Never type a seed phrase or import a key on stage or anywhere else.

### Network slow

1. Keep talking. A pending stamp is the honest state: "It's waiting for the next block. QIE makes one about every 3.6 seconds; this Wi-Fi is slower than that."
2. Switch phone A, then laptop A, to the hotspot.
3. The phone also watches the chain directly, so the stamp appears as soon as the presence is mined, even if the relay's answer is lost.
4. After 30 seconds with nothing, play the check-in clip and move on. Come back at the end; it will have landed.

### Projector

1. Swap the cable or adapter, then mirror instead of extend.
2. If the code scans badly from the projector, hand out the printed card so judges open `/judges` on their own laptop and scan it with their phone.
3. With no projector, present from laptop A turned toward the judges.
4. Never show a screenshot of the code as something to scan; it expires within two minutes.

### Phone camera

1. Move closer, tilt away from glare, raise the brightness.
2. Use Google Lens or the phone's QR scanner, or open https://showmark.vercel.app/scan.
3. If the link opened inside another app's browser, open it in Chrome.
4. Switch to phone B, or ask a judge who has checked in to show their phone.

### Chain, RPC or explorer down

1. The app reads through a fallback across the public RPC endpoints, so reload once.
2. If the chain is not producing blocks, say so, play the video clips and show the evidence screenshots. Never pretend a live transaction happened.

### Relayer out of gas

1. The backup sends QIE to the relayer `0xAaca310b66413Ebbf240b59dFE75Fb873d903660` from the team wallet. This is a transfer, not a production change.
2. Meanwhile, play the check-in clip and continue.

### Judges' desk pool empty or at capacity

1. Check-ins still record and stamps still land; only the payout waits, and the cron pays it once the pool is topped up.
2. The team sponsor tops up the pool from the sponsor console after the demo, not during it.

### Remote demo over a video call

1. Share laptop A's screen and paste `https://showmark.vercel.app/judges` in the chat, so judges open the code on their own laptop, which scans far better than a compressed stream.
2. Mirror phone A into the shared screen.
3. Say the honest line from slide 3: scanning a code through a video call is exactly the relay that mode 1 cannot stop, which is why sponsors can require mode 2.

## What to say when something breaks

- "That's the slow path, and it's worth seeing. The stamp is pending because the block hasn't landed yet."
- "The wallet won't open on this machine, so here is the withdrawal it made earlier, on the explorer."
- "Live demos fail sometimes, so here is the recording, and every transaction in it is on the explorer."

Never claim something worked that the audience did not see working.

## After the demo

- Note what failed and which fallback was used in `docs/STATUS.md`.
- Check the pool balance before the next slot.
- Save the judges' check-in transaction hashes in `docs/EVIDENCE.md`.
