# Team presentation

Ten slides for demo week (1 to 5 Dec), live at https://showmark.vercel.app/deck. Refreshed on 30 Nov 2026 with what is now known. Slide 3 embeds the real Judges' desk code and slides 6 and 7 read the chain, so the page stays current on its own; this file is the source text and the speaker notes.

Mainnet facts come from `packages/contracts/deployments/1990.json` (deployed 30 Nov 2026, block 12285534). `[[FILL: ...]]` needs a person. We have no outside users yet, and the deck says so.

## Visual system for every slide

- Canvas: warm paper (`--paper` #F3EFE6) with a faint grain, 16:9. Night desk (`--night` #12110F) only in a dark room.
- Ink black (`--ink` #141311) for text, rules and diagrams, `--ink-soft` #4A4640 for secondary text.
- One vermilion mark per slide at most (`--vermilion` #E4442B). Stamp blue for links and data marks, ledger green only for "settled".
- Instrument Serif headlines in sentence case, Geist body, Geist Mono for every number, address, amount and hash.
- A perforated ticket edge along the bottom, the slide number in mono bottom right, the wordmark bottom left.
- Never gradients, glass, glow, emoji, stock crowds or long bullet lists.

Each slide's notes take about 30 seconds, which leaves time for the live check-in on slide 3.

---

## Slide 1. Problem

**Headline:** Sponsors pay for headcounts nobody can check

**On the slide:**

- A sponsor funds an event and gets back a number, a few photos and a thank-you slide.
- Nobody can tell how many of those people were really there, so sponsors guess and organizers round up.

**Speaker notes:** "We run campus sessions and city meetups, and every sponsor conversation ends the same way. They ask how many people came, we give them a number, and they have to take our word for it. Next time they fund less, because they can't tell the organizers who fill rooms from the ones who round up. [[FILL: one real story from our own events, told with permission or anonymized, or drop this sentence]]"

**Visual:** An ink line drawing of a paper attendance sheet, its handwritten headcount struck through with one vermilion line.

---

## Slide 2. The primitive

**Headline:** Money that moves only when a person is at the door

**On the slide:**

- A sponsor locks a budget in escrow on QIE.
- Each verified presence pays a fixed amount, split between the organizer and the attendee.
- Whatever nobody earns goes back to the sponsor.

**Speaker notes:** "Showmark is presence-conditional payment. The sponsor's money sits in a contract, and the only thing that releases it is a person verified at a real door at a real time. The attendee gets a share, the organizer gets a share, and the sponsor gets back every unit nobody earned. Attendance badges exist and quest platforms exist, but sponsorship that settles per verified person is new. The closest thing on QIE, Northeside's HostRewards, pays online league hosts from operator-posted Merkle roots; we pay for physical presence, per check-in, on chain."

**Visual:** Three boxes in a ledger line, "Escrow", "Presence", "Split and refund", with a slightly rotated vermilion stamp with an ink-bleed edge landing on "Presence".

---

## Slide 3. Live demo

**Headline:** Check in now, from your own phone

**On the slide:**

- The Judges' desk is a real event on QIE Mainnet, open until 13 Dec.
- Point your camera at the code and open the link. The stamp lands in about 8 seconds.
- Each check-in pays 0.05 QIE from a team-funded pool: 80 percent of what is left after the 1 percent fee goes to you, the rest to the organizer.

**Speaker notes:** "This code is live. It is the real door for our Judges' desk, re-signed every fifteen seconds by a door key that lives only on our server. Scan it with your phone camera; you need no app and no wallet. [pause while judges scan] Watch the count on the right go up. Each tick is a check-in transaction and a payout transaction on QIE Mainnet that you can open on the explorer. One honest note: if you are scanning this through a video call, you are doing exactly what our rotating code cannot stop, which is someone relaying the screen. That is why sponsors can require mode 2, where the door scans you instead. This desk is our own team-funded event, so please treat it as a working demo and not as traction."

**Visual:** The live door code (from `/api/judges-desk/pass`) at full height on the right two-thirds, with the live count as the centerpiece. On the left, the three lines above and the event id in mono: `event 1 on chain 1990`.

---

## Slide 4. How it works

**Headline:** Three signatures in, one stamp and one payout out

**On the slide:**

- Every 15 seconds the door signs a pass carrying a throwaway ticket key that exists only in the QR, the attendee's phone signs the check-in with its own pass key and with that ticket, and our relayer pays the gas.
- `ShowmarkRegistry` checks all three signatures, the door key and the pass age against block time, then records presence once and mints a soulbound stamp.
- `CampaignVault` settles each funded campaign in a separate transaction, so a broken campaign can never block a check-in.

**Speaker notes:** "Three keys sign every mode 1 check-in. The door key is authorized on chain by the organizer for one event. The ticket key is new every fifteen seconds and its private half never leaves the QR, so reading a door pass off the chain lets nobody in; that was the critical finding in our first audit round, and this is the fix. The pass key lives on the phone and never needs gas. Payment happens in the vault right behind the check-in, usually in the same block. We split them on purpose: an empty budget or a stale price can delay a payout, but it can never stop someone being checked in."

**Visual:** The architecture diagram from `docs/ARCHITECTURE.md` redrawn in ink: door, phone, relayer, registry, stamp, vault, wallet. Contract names in mono, the `checkInBatch` arrow in vermilion, a small ledger-green tick on `settleBatch`.

---

## Slide 5. QIE integrations

**Headline:** Built on QIE where the product needs it

**On the slide:**

| Component | What it does in Showmark |
|---|---|
| QIE Wallet | Sign-in, linking a pass and withdrawing, found by its EIP-6963 id |
| QIE ID | `.qie` names across the app, and an optional gate checked on chain at settlement |
| QIE and QUSDC | Escrow and payouts, native QIE by default |
| QIE/USDT oracle | Dollar budgets paid in QIE, with a 48 hour staleness limit that defers instead of mispricing |
| QIEDEX | Fund a QUSDC campaign from QIE through the router |
| Safe | Owns every contract, arbitrates bonds, and runs the sponsor console as a Safe App |
| MCP | Agents read verified reach next to the QIE Wallet MCP |

**Speaker notes:** "Every row is here because the product breaks without it. The QIE ID gate reads QIE's own name registry through a small adapter that can never revert a payout; we found in Phase 0 that a Zone balance is not a reliable signal, so we don't use it. The oracle limit is 48 hours because we measured the feed's real gaps, up to 50 hours. And every contract is handed to a Safe on safe.qie.digital instead of a team member's key. Today that Safe has one owner and a threshold of one, so adding a second owner and raising the threshold is our next step."

**Visual:** The table set like an official form with ruled lines and mono component names, a tiny ink stamp per row.

---

## Slide 6. Traction

**Headline:** Real people, read straight from the chain

**On the slide:**

- We have not run a public event yet, so we have no outside users or sponsors to show. These numbers are read live from QIE Mainnet and will say so too.
- Verified attendees, events, new QIE Wallet users and transactions, from `/traction`, with team-funded pools labelled apart from outside sponsors.
- What is ready: the Judges' desk, the organizer playbook in English and Hindi, and a calendar of our own events from 10 Dec.

**Speaker notes:** "We'll be straight with you. We finished building this week, so the only check-ins on mainnet so far are the team's and yours at the Judges' desk, and the page you're looking at labels them that way. What we can show is that the whole loop works on the real chain, that it was tested to the point where every check-in that reached our relayer under load was recorded, and that the next ninety days are planned against the hackathon's milestone types. [[FILL: if any real event happens before the demo, one sentence on it with its numbers from /traction]]"

**Visual:** The `/traction` headline numbers rendered live in Geist Mono, each with a stamp-blue "view on explorer" link, and a thin rule between "team-funded" and "external sponsors". Zeros are shown as zeros.

---

## Slide 7. Business model

**Headline:** We earn only when a real person shows up

**On the slide:**

- A 1 percent protocol fee on each settled presence, paid to the protocol Safe. The contract caps it at 5 percent and fixes it per campaign when the campaign is created.
- Sponsors pay a cost per verified attendee instead of a flat fee for a guessed headcount.
- First market: campus and city events we already run. Next: brand activations and store visits, where the same contract pays for a verified walk-in.

**Speaker notes:** "Our revenue is a fee on settled sponsorship, one percent at launch, so we only make money when a sponsor gets a real person. Our own team-funded pools pay it too, so the revenue number on chain is honest. The fee can never be raised on a live campaign. We start where we have distribution, our own campus and city events, and the next step is retail: a store visit is the same primitive with a door at the shop entrance."

**Visual:** An ink receipt, itemized in mono: "verified presence", "attendee share", "organizer share", "protocol fee 1%", "refunded to sponsor". The fee line carries the vermilion mark.

---

## Slide 8. Security

**Headline:** What we protect, and what we do not

**On the slide:**

- Contracts are original, immutable and owned by a Safe, and pausing never blocks refunds or withdrawals.
- 242 tests with 100 percent line and branch coverage, invariant tests for all ten invariants, and four rounds of independent review ending in a go for mainnet.
- Honest limits: anyone who can see the door screen can share it within the pass window, bond arbitration is our Safe in v1, and a free QIE ID is a weak sybil filter on its own.

**Speaker notes:** "We wrote down ten invariants before writing the contracts, for example that a sponsor can always refund three days after the campaign ends, even while we're paused, and each one is tested. A separate reviewer that did not write the code went four rounds and found one critical bug, door passes readable from the chain, plus four mediums; all are fixed and each exploit is kept as a regression test. Two lows are accepted and documented. And we name our limits: the rotating code stops screenshots and chain reading, not a live stream, so sponsors who care require mode 2."

**Visual:** A two-column ledger page: "Enforced on chain" with ledger-green ticks, "Known limits" in ink with a vermilion margin mark. Finding ids (C-01, M-01, M-02, N-01, N2-01) in mono.

---

## Slide 9. Roadmap

**Headline:** The next 90 days are already on the calendar

**On the slide:**

- 10 Dec to 10 Mar: our own campus sessions, meetups and sponsored events, mapped to four milestone types in `docs/MILESTONES.md`, each with an on-chain metric.
- Series and streaks for recurring meetups, so regulars show up on chain.
- WalletConnect for linking QIE Wallet on phones, then store-visit pilots.
- `IPresence`, the SDK and the MCP server, so other QIE apps can gate on real-world presence.

**Speaker notes:** "The hackathon pays half the prize after three traction milestones in ninety days, and we planned for four: new wallets, transactions, people who come back, and monthly active attendees. Each one is a number anyone can recompute from our contracts' events. [[FILL: name the first two events on the calendar and their expected size]]"

**Visual:** A passport calendar page with three months in a row and each planned event as an ink stamp outline. The 10 Dec start date carries the vermilion mark.

---

## Slide 10. Team

**Headline:** The people who run the doors also wrote the code

**On the slide:** one row per person, set like a passport data page.

| Name | Owns | |
|---|---|---|
| `[[FILL: name]]` | `[[FILL: area]]` | `[[FILL: college, student yes or no]]` |
| `[[FILL: name]]` | `[[FILL: area]]` | `[[FILL: college, student yes or no]]` |
| `[[FILL: name]]` | `[[FILL: area]]` | `[[FILL: college, student yes or no]]` |

- Built with AI assistance, which the hackathon encourages. Every area has a named owner who can explain it today.
- Repo: https://github.com/Adwaitbytes/showmark. App: https://showmark.vercel.app.

**Speaker notes:** "We are [[FILL: team name]]. Each of us owns one part and can take any question on it now. [[FILL: who answers contracts, who answers the relayer, who answers events]]. Thank you; the Judges' desk stays open through the tenth."

**Visual:** Each person as a passport data page with initials in a guilloche frame seeded by their wallet address, name in serif, role in Geist, `.qie` name or address in mono.

---

## Changes needed on the live page

The lead owns `apps/web/src/app/(public)/deck/page.tsx`. To match this text:

- Slide 4 headline still says "Two signatures in"; mode 1 now carries three (D-031).
- Slide 6 should state plainly that there are no outside users yet.
- The team slide waits for the roster.
