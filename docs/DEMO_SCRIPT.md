# Demo video script

Refreshed on 30 Nov 2026 for tonight's submission. This version can be made today with what exists: screen recordings of the production app, a phone checking in at the Judges' desk, the explorer, and one human voice. There has been no public event yet, so the video shows no crowd and claims no users. When the first real event happens, the beats marked LATER get real footage and the video is re-cut.

Showmark is live on QIE Mainnet since 30 Nov 2026, 22:00 IST, and the Judges' desk is mainnet event 1. There is no mainnet check-in yet; the first will be the team's own, filmed for this video. `[[FILL: ...]]` is filled from that first check-in or by a person.

## The brief for this video

- Length: 2:30 target, hard stop at 3:00. The FAQ makes a video mandatory and sets no length.
- Where it goes: YouTube, public or unlisted (the form's example link is YouTube). Title: "Showmark: sponsors pay only for people who actually show up".
- Voice: one team member reading the lines below in their own voice, close to a phone mic in a quiet room. No synthetic voice.
- Captions: burned in and uploaded as `.srt`. Sentence case, at most two lines of about 42 characters.
- Footage rule: every check-in, payout and number on screen is real and on chain. Recordings made against testnet are captioned "QIE testnet". Mainnet recordings replace them as soon as mainnet is live. Nothing is mocked.

### Shot types

| Tag | Meaning |
|---|---|
| SCREEN | Screen recording of https://showmark.vercel.app or the explorer, desktop at 1920 by 1080 or the phone at native size |
| PHONE | A second phone filming a real phone scanning the Judges' desk door code from a laptop screen |
| TEAM | The team on camera |
| LATER | Needs a real event. Use the stated stand-in tonight |

## Script

About 340 words of voiceover at a calm 150 words a minute.

### 0:00 to 0:12. Cold open (PHONE)

- Shot: a laptop showing https://showmark.vercel.app/judges with the code rotating, and a hand raising a phone to it. The stamp lands on the phone.
- Voiceover: "That stamp is a real check-in on QIE, and it just paid the person holding the phone out of a sponsor's budget. Here is why that matters."
- Caption: "Judges' desk, QIE Mainnet" (or "QIE testnet" if recorded before mainnet)

### 0:12 to 0:30. The problem (SCREEN)

- Shot: slide 1 of https://showmark.vercel.app/deck, the struck-through headcount.
- LATER: replace with the organizer at a real entrance with a paper sign-in sheet.
- Voiceover: "Event sponsorship runs on a number someone typed into a slide. The sponsor pays for the headcount and has no way to check it, so good organizers can't prove anything and sponsors fund less every year."
- Caption: "Sponsors pay for headcounts they cannot check."

### 0:30 to 0:45. The primitive (SCREEN)

- Shot: slide 2 of the deck, the stamp landing on "Presence".
- Voiceover: "Showmark makes the check-in the payment. A sponsor locks a budget in escrow on QIE, each verified person at the door releases a fixed amount to the organizer and the attendee, and whatever nobody earns goes back to the sponsor."
- Caption: "Sponsors pay only for people who actually show up."

### 0:45 to 1:10. The check-in (PHONE, then SCREEN on the phone)

- Shot 4a: over the shoulder as the phone camera points at the door code.
- Shot 4b: the phone's own screen recording, uncut, from the page opening to the stamp press.
- Shot 4c: tap the transaction link under the stamp; the explorer opens on the `CheckedIn` log.
- Voiceover: "Point the camera at the door and open the link. You need no app, no wallet and no gas, because our relayer pays. Behind the scenes the phone signs with a key it made for itself, and the code carries a throwaway ticket that only exists on that screen, so a code read from the chain lets nobody in. We measured seven to nine seconds from scan to stamp."
- Caption: "7.4 to 8.9 s scan to stamp, measured on the production app." Use the time from shot 4b instead if it was measured on mainnet: `[[FILL: seconds measured from shot 4b]]`.

### 1:10 to 1:25. The door and its limits (SCREEN)

- Shot: the door screen at `/door/[eventId]` with the code rotating and the count ticking, then the organizer's mode 2 scan view at `/door/[eventId]/scan`.
- Voiceover: "The door re-signs every fifteen seconds and the chain rejects old codes. Someone streaming the screen could still let a friend in, so sponsors who care can require the door to scan each person instead."
- Caption: "Mode 1: rotating signed code. Mode 2: the door scans you."

### 1:25 to 1:45. The money (SCREEN)

- Shot 6a: the explorer page for the settlement transaction right after the check-in, zoomed to the `Settled` log showing gross, attendee share, organizer share and fee.
- Shot 6b: the sponsor console for the Judges' desk pool, with each payout linked to the explorer and the refund date.
- Voiceover: "Payment is a separate transaction, so a broken campaign can never block a check-in. This one moved 0.05 QIE from escrow: 0.0396 to the attendee, 0.0099 to the organizer, and a one percent fee to the protocol Safe. The sponsor can open every line."
- Caption: "Settled on QIE Mainnet, tx [[FILL: first 6 and last 4 characters of the first mainnet settlement hash]]"

### 1:45 to 1:57. The passport (SCREEN on the phone)

- Shot: "Open my passport": the stamp with its slight rotation and ink edge, the reward waiting, and the "Link QIE Wallet" button.
- Voiceover: "Attendees keep a passport of every place they actually showed up. When they want their reward, they link QIE Wallet once and withdraw."
- Caption: "Soulbound stamps. Rewards withdraw to QIE Wallet."

### 1:57 to 2:12. Built to be trusted (SCREEN)

- Shot: `packages/contracts/docs/AUDIT.md` verdict line on GitHub, then the coverage table in the contracts README, then a contract's verified source on the explorer.
- Voiceover: "The contracts are ours, immutable and owned by a Safe. Two hundred forty-two tests at full coverage, and four rounds of independent review that found a critical bug we fixed before mainnet."
- Caption: "242 tests, 100% coverage, 4 audit rounds, verdict: go."

### 2:12 to 2:22. Integrations (SCREEN)

- Shot: slide 5 of the deck, one row lit at a time.
- Voiceover: "It's built on QIE where it counts: QIE Wallet, QIE ID names, QIE and QUSDC escrow, the price oracle, QIEDEX, a Safe, and an MCP server for agents."
- Caption: "QIE Wallet, QIE ID, QIE, QUSDC, oracle, QIEDEX, Safe, MCP."

### 2:22 to 2:35. Honest traction and the plan (SCREEN, then TEAM)

- Shot: `/traction` as it is at recording time, then slide 9 of the deck. LATER: the team at a real event.
- Voiceover: "We finished this week, so we have no outside users yet, and our traction page says so straight from the chain. From the tenth of December we take it to the events we run, and we've planned four milestones with an on-chain number for each."
- Caption: "Traction read live from the chain: showmark.vercel.app/traction"

### 2:35 to 2:45. Try it (SCREEN, end card)

- Shot: the Judges' desk page, then the end card on paper: Showmark wordmark, `showmark.vercel.app/judges` and `github.com/Adwaitbytes/showmark` in mono.
- Voiceover: "Open showmark dot vercel dot app slash judges on a laptop, scan it with your phone, and get your own stamp. We're [[FILL: team name]]."
- Caption: "showmark.vercel.app/judges"
- Never show the door QR as something to scan from the video. It expires within the event's pass age.

## Shot list

| ID | Type | What | Source | Needs |
|---|---|---|---|---|
| S1 | PHONE | Phone scanning the Judges' desk on a laptop, stamp lands | Film tonight | A phone that has never used Showmark, so the guest flow shows |
| S2 | SCREEN | Deck slides 1, 2, 5, 9 | https://showmark.vercel.app/deck | Final copy |
| S4b | SCREEN | Uncut phone recording, page open to stamp | Phone screen recorder, or `docs/video/scripts/record-checkin.mjs` | Uncut so the time is honest |
| S4c | SCREEN | Explorer `CheckedIn` log | mainnet.qie.digital (testnet.qie.digital before mainnet) | Hash readable |
| S5 | SCREEN | Door screen and the mode 2 scan view | `/door/[eventId]`, `/door/[eventId]/scan` | A real event id |
| S6a | SCREEN | Explorer `Settled` log | Explorer | Amounts readable at 125 percent zoom |
| S6b | SCREEN | Sponsor console for the Judges' desk pool | `/sponsor/[campaignId]` | Signed in as the team sponsor |
| S7 | SCREEN | Passport | `/me` on the phone | The pass from S1 |
| S8 | SCREEN | Audit verdict, coverage, verified source | GitHub and explorer | |
| S9 | SCREEN | `/traction` | Production | Recorded the same night, timestamp in caption |
| S10 | TEAM or LATER | Team | Phone on tripod | `[[FILL: whether the team appears tonight]]` |

## Edit checklist

- [ ] Under 3:00.
- [ ] Every hash on screen opens on the explorer named in the caption.
- [ ] Testnet footage is captioned "QIE testnet"; no testnet shot is called mainnet.
- [ ] No number of users or sponsors appears that is not on `/traction`.
- [ ] Captions follow the copy rules: no dashes, no exclamation marks, no emoji, no banned words.
- [ ] YouTube description lists the app, Judges' desk, deck and repo URLs and the mainnet registry and vault addresses.
