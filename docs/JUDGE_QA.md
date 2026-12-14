# Judge Q&A

The 40 hardest questions we expect in demo week, with the answer we give and where the proof lives. Refreshed on 30 Nov 2026 against the final audited contracts (`packages/contracts/README.md`, `packages/contracts/docs/AUDIT.md`), `docs/SECURITY.md`, `docs/DECISIONS.md` and `docs/EVIDENCE.md`.

How to use this:

- Answer in your own words. These are the facts to hit, not lines to recite.
- Lead with the honest limit when there is one.
- If you do not know, say so and say where you would look. Never guess a number.
- Mainnet addresses are in `packages/contracts/deployments/1990.json` (chain 1990, deploy block 12285534). `[[FILL: ...]]` needs a person.

## Contracts

**1. Walk me through exactly what happens on chain when someone checks in.**
In mode 1, every 15 seconds the door creates a throwaway ticket key, signs `DoorPass(eventId, issuedAt, ticket)` with its authorized door key, and puts the ticket's private key in the QR's URL fragment. The phone signs `CheckIn(eventId, attendee, 1)` with its pass key and `Ticket(eventId, attendee)` with the scanned ticket key, and the relayer submits all three signatures in `checkInBatch`. `ShowmarkRegistry` verifies them against its EIP-712 domain, checks the door key's authorization, the pass age against block time, the event window and capacity, then records presence once, updates the streak and mints a soulbound stamp whose token id is the event id. Each item returns a status code instead of reverting, so one bad check-in never sinks the batch.
Proof: `packages/contracts/README.md` "How a check-in is proven", `packages/contracts/src/ShowmarkRegistry.sol`, EVIDENCE.md journey 2.

**2. Why are check-in and payment two transactions? One would be cheaper.**
So that no money problem can ever stop a person being checked in (invariant 2). The registry never calls the vault, so an empty budget, a paused vault or a stale oracle can delay a payout but never a presence. The relayer sends `settleBatch` straight after the check-in with the next nonce, and a sync cron (paused between events, D-048) retries any settlement that can now pay, such as a check-in made before its event was approved.
Proof: D-004, D-025, invariant 2 in `packages/contracts/test/invariant/Invariants.t.sol`, the retried payout in EVIDENCE.md (Settled 0x6a7837d3).

**3. What stops the same person being paid twice?**
Presence is recorded at most once per event and attendee (invariant 1), and the vault marks each campaign, event and attendee as settled before crediting anything, so a repeat returns `AlreadySettled`. Pass-to-wallet links are one-to-one and permanent, so one wallet cannot collect a QIE-ID-gated campaign again through a second pass. One human with several passes is a sybil question, answered in 14 to 16.
Proof: `CampaignVault.settle`, invariant 1, D-006.

**4. How do you know the vault is solvent?**
For every token the vault tracks `totalLiabilities`, campaign balances plus everything owed to people, and the handler-based invariant suite asserts the vault's balance never drops below it across 256 runs of 128 random calls, with no handler reverts, including under fail-on-revert. ERC-20 deposits are credited by the actual balance change, so a fee-on-transfer token cannot over-credit a campaign. Payouts are credited as claimable balances and only leave through `withdraw`. One trust assumption sits outside our code: QUSDC's issuer can burn QUSDC held by any address, including the vault (audit I-02).
Proof: EVIDENCE.md "Tests", `packages/contracts/test/invariant/`, contracts README "Trust assumptions".

**5. Can your team take the sponsors' money?**
No. The contracts are immutable with no proxy and `renounceOwnership` is disabled. The owner, the protocol Safe, can pause new activity, set the fee within a hard 5 percent cap for new campaigns, change the fee recipient and the stamp metadata URL, and resolve bond challenges by slashing bonded stake. None of that touches campaign balances or claimable balances, and refund and withdraw keep working while paused. The deploy script refuses mainnet without a Safe. One honest detail: our Safe has one owner with a threshold of one today, so adding owners and raising the threshold comes next.
Proof: SECURITY.md "Trust and centralization", audit I-03 and L-06, invariants 4, 7 and 9. Safe: https://mainnet.qie.digital/address/0x0807AEdb08DC7c7A998CC7828E161859b7931FdE, pending owner of all four Ownable contracts until its owner signs the acceptance batch.

**6. How does dollar pricing work, and what happens when the oracle goes stale?**
A campaign can price each presence in dollars and pay it in native QIE at the oracle price at settlement. The mainnet feed is QIE/USDT, so "dollars" are really USDT (audit I-01). A round older than 48 hours, non-positive, incomplete, dated in the future or malformed defers that item with `PriceStale` instead of paying a wrong amount, and a malformed answer can no longer revert a whole batch (audit L-02). We set 48 hours because the feed is pushed by one account with a measured p99 gap of 29.5 hours and a longest gap of 50 hours, and fixed token pricing is the default in the sponsor form.
Proof: D-003, D-019, contracts README "How money moves".

**7. Why no upgradeability? What if you find a bug after launch?**
Sponsors trust us with escrow, and a proxy would let whoever holds the admin key change the rules under them. If we find a bug, the Safe pauses new campaigns and check-ins, we deploy a fixed version, and existing sponsors still refund and attendees still withdraw from the old contracts. One caveat we document: settlement deadlines keep running during a pause, so the Safe must unpause before a live campaign's grace period ends (audit L-04, accepted).
Proof: invariant 9, SECURITY.md table, contracts README "Pause and the grace period".

## Security

**8. Could a valid signature be replayed on another event, contract or chain?**
Every signature is EIP-712 with domain "Showmark", version 1, the chain id and the registry as verifying contract. The event id is inside every struct, `CheckIn` also binds the proof mode so a mode 2 code cannot be replayed as a weaker mode 1 presence (audit M-01), ticket signatures bind the attendee, door passes expire against block time, and wallet links carry a deadline. Replaying a check-in on the same event is rejected because presence already exists.
Proof: invariant 6, SECURITY.md finding M-01, `apps/web/src/lib/chain/eip712.ts`.

**9. What happens if your relayer key leaks?**
It holds gas money only, has no owner powers, and cannot forge the attendee, door or ticket signatures every check-in needs. A thief could spend the gas tank or relay real signed check-ins we would have relayed anyway. We would rotate the key in the environment and move what is left, because nothing on chain trusts the relayer's address. Unlinked accounts can only withdraw for themselves, so the relayer cannot push anyone's rewards anywhere (D-029).
Proof: SECURITY.md "Off-chain risks", `apps/web/src/server/relayer/`.

**10. Can someone burn your relayer's gas with junk requests?**
The relayer only sends to the registry and the vault, simulates every call first and drops anything that would fail, so junk costs nothing. It allows 3 check-ins a minute per pass and 120 a minute per IP, which is high because a venue's Wi-Fi puts a whole room behind one address (D-026). A mode 1 check-in uses about 115,000 gas and a first settlement about 217,000, so at about 1 gwei each costs a fraction of a thousandth of a QIE, and the relayer logs a warning when its tank runs low.
Proof: D-026, gas figures in `packages/contracts/README.md` "Test".

**11. How do you handle reentrancy on native QIE payouts?**
Everyone is paid by pull: settlement only credits balances, and `withdraw` zeroes the balance before sending, behind a reentrancy guard. QIE Mainnet rejects Cancun opcodes, so we compile for shanghai, use the storage-based guard, and pinned OpenZeppelin to v5.1.0, the newest release with no `mcopy`, `tstore` or `tload` in anything we compile. An invariant test pays a malicious receiver that tries to re-enter and checks it cannot drain or double-claim.
Proof: D-002, D-027, invariant 8.

**12. What if an attendee loses their phone or clears their browser?**
A pass never holds funds: rewards sit in the vault and, once the pass is linked, can only be withdrawn to the linked wallet, and linking moves the stamps to that wallet. An unlinked guest who clears their browser loses that pass and whatever it has not withdrawn, which is a real limit. Wallet-first users can recreate their pass on a new phone from a wallet signature. Linking from a phone needs WalletConnect, which is next on the roadmap; today linking works with the QIE Wallet browser extension.
Proof: D-006, D-009, D-021, `apps/web/src/lib/wallet/pass.ts`.

**13. Who audited your contracts?**
Not a paid audit firm, and we say so. A separate reviewer agent that did not write the contracts went four rounds against our invariants and threat model and wrote an exploit test for every finding: one critical (mode 1 door passes readable from calldata), four mediums and a set of lows. Every one is fixed or explicitly accepted (L-01 and L-04), every exploit is kept as a regression test, and the final verdict is go for mainnet. On top of that: 242 Foundry tests with 100 percent line, statement, branch and function coverage, and Slither results each with a written justification.
Proof: `packages/contracts/docs/AUDIT.md`, `packages/contracts/docs/slither.md`, EVIDENCE.md "Tests".

## Sybil resistance

**14. What stops one person making fifty passes and checking in fifty times?**
Every check-in needs the door's signature and a fresh ticket from a code shown at a real place inside the event window, and each event has a capacity cap, so passes alone get you nothing. In mode 1, one person at the door with several phones or browser profiles could check in several passes; the per-pass limit and the one-presence rule only slow that down. In mode 2 staff scan each attendee's code, so fifty passes means fifty scans in front of a person, and sponsors can cap payouts per event and in total.
Proof: SECURITY.md "Proof of presence, honestly", `maxPerEvent` and `maxTotal`.

**15. A QIE ID is free. Isn't that a useless sybil filter?**
On its own it is weak, and our docs say so. It ties the payout to a named wallet, and because pass-to-wallet links are one-to-one, one QIE ID cannot collect a gated campaign through many passes. We read names from QIE's free name registry, not Zone balances, because Phase 0 found Zone balances are not a reliable signal; that registry is an upgradeable proxy owned by one QIE account, which is a trust assumption we state. The real defense is presence itself, the organizer's bond and the sponsor's choice of which events to fund.
Proof: D-018, contracts README "Trust assumptions", `packages/contracts/src/QieIdCheck.sol`.

**16. The organizer controls the door. What stops them checking in their own passes?**
This is the main attack, because the organizer also earns the organizer share. Sponsors either approve each event by hand or open a native-QIE campaign to bonded organizers, and then the organizer's total payouts through the bond are capped by the bond and the organizer must opt in to each open campaign. A sponsor can file a challenge, a claim sized by what that campaign paid through the bond, and the protocol Safe decides whether to slash. Arbitration is centralized in v1 and we say so.
Proof: audit M-02, N-01, N2-01, N3-01, N3-02, contracts README "Arbitration", `packages/contracts/src/OrganizerBond.sol`.

**17. Paying attendees attracts farmers. Why pay them at all?**
The attendee share is what turns a guest pass into a QIE Wallet user, because withdrawing is the moment they connect a wallet. Sponsors choose the split per campaign from zero to all of it, so a sponsor worried about farming can pay only the organizer and still get verified reach. Per-head amounts stay small (the Judges' desk pays 0.05 QIE per check-in), which keeps the prize low compared with the effort of standing at a real door.
Proof: `attendeeShareBps`, `scripts/judges-desk.mjs`.

**18. How would a sponsor spot farming after the fact?**
The sponsor report flags three soft signals: a burst of 30 or more check-ins inside 60 seconds at one event, one organizer receiving 60 percent or more of payouts once there are at least 10, and attendees paid at two events within 30 minutes. They are labelled soft everywhere, because they are hints and not proof. A sponsor who sees them can revoke the event for future payouts and, for bonded campaigns, challenge the organizer.
Proof: `apps/web/src/lib/sponsor/anomalies.ts` and its tests, sponsor report at `/sponsor/[campaignId]/report`.

**19. Your Judges' desk code is on a public page. Isn't that farmable?**
Yes, by design: it is the one event anyone can reach from a screen, so a judge can try it from anywhere, with a door key held on our server. It is capped at 500 check-ins, paid from a team-funded pool of 2 QIE (40 check-ins at 0.05 QIE), ends on 13 Dec, and the page says it is run by the team. Its payouts are labelled team-funded on `/traction`; its check-ins currently count in the attendee total like any other, so we call them out whenever we quote that number.
Proof: D-040, `scripts/judges-desk.mjs`, https://showmark.vercel.app/judges.

## Proof modes

**20. Mode 1 can be beaten by someone streaming the door screen. Why ship it?**
Because it is the only mode that needs no staff, runs from a projector and moves a crowd of hundreds. Since the C-01 fix, reading the chain or replaying an old pass admits nobody, so what remains is someone who can see the live code, in the room or through a stream or photo, sharing it within the pass window (two minutes by default). Sponsors who care set `minProofMode` to 2 and the vault refuses to pay mode 1 presences. We say this in SECURITY.md instead of hiding it.
Proof: SECURITY.md "Proof of presence, honestly", audit C-01, D-031.

**21. How does mode 2 work, and what if the venue has no internet?**
The attendee shows a code signed `CheckIn(eventId, attendee, 2)`, staff scan it at `/door/[eventId]/scan`, and the door key signs `DoorAttest(eventId, attendee, attestedAt)`, which binds the proof to that one address. Attestations queue offline and can be submitted until three days after the event ends, and the presence is dated by when it was attested, not when it was submitted (audit L-05). An expired door key can still sign attestations dated inside its old validity, so organizers revoke a key when a shift ends (audit L-01, accepted).
Proof: contracts README "How a check-in is proven" and "Door key validity".

**22. Why is the door code a URL, and how long is a pass valid?**
The QR is a plain link, `/c/{eventId}.{issuedAt}.{doorSig}#{ticket key}`, so any phone camera opens it straight into the check-in page and checks in without a tap. The ticket key sits in the URL fragment, which browsers never send to a server, so it stays out of our logs (audit N-03, D-036). Each event sets `maxPassAge` between 30 and 600 seconds; the organizer form defaults to 120 seconds, long enough for slow mobile data in a crowded hall and short enough that a forwarded code dies quickly.
Proof: `apps/web/src/lib/qr/payload.ts`, `apps/web/src/app/(organizer)/_lib/event-form.ts` (`DEFAULT_PASS_AGE`).

**23. What if the door's clock is wrong, or the chain is slow?**
The contract tolerates a door time up to 30 seconds ahead of block time and rejects anything further. Freshness is measured against the block that includes the check-in; blocks come about every 3.6 seconds, and our relayer's median from request to transaction hash under load was 3.1 seconds, so a two-minute pass age leaves wide margin. The phone also watches the chain directly, so a lost relay response cannot leave someone stuck on a spinner after their presence is recorded.
Proof: EVIDENCE.md load test run 2, commit 8e4ecf0.

## Business model

**24. How do you make money?**
A 1 percent protocol fee on each settled presence, taken before the split and paid to the protocol Safe. The contract caps it at 5 percent and snapshots it per campaign, so it can never rise on a live campaign. Our own team-funded pools pay it too, so the fee revenue on chain is honest, and we earn nothing on no-shows.
Proof: D-042, invariant 7.

**25. Why would a sponsor switch from a flat sponsorship fee?**
Because they stop paying for people who did not come, and every line of their report is a transaction they can open. Organizers who really fill rooms can prove it and ask for more next time. Switching is cheap: a sponsor funds a campaign from QIE Wallet or a Safe, approves events, watches payouts land with explorer links, and pulls back unspent budget three days after the campaign ends.
Proof: sponsor console at `/sponsor`, EVIDENCE.md wallet journey 3.

**26. Why does this need a blockchain?**
Three things a database cannot give a sponsor: neutral escrow that neither side can change after people show up, a public receipt for every presence and payout that the sponsor can audit without trusting the organizer or us, and presence that other contracts can read through `IPresence` to gate their own rewards. QIE makes it practical, because a check-in costs a tiny fraction of a QIE and confirms in seconds.
Proof: `packages/contracts/src/interfaces/IPresence.sol`, `packages/contracts/src/examples/PresenceGatedMint.sol`.

**27. Most attendees don't care about crypto. How do you get them through?**
They don't need to. Opening the door link creates a guest pass on the phone and checks in, with no wallet, no install and no gas, and the stamp lands in about 8 seconds. Crypto only appears when they want to withdraw, and then they link QIE Wallet once. `/traction` reports how many guests take that step.
Proof: EVIDENCE.md journeys 2 and 3 (7.4 and 8.9 seconds), `/traction` conversion rate.

**28. Who pays you first, and how do you grow beyond your own events?**
Nobody outside the team has paid yet; our first pools are team-funded and labelled that way. We grow along distribution we already have, the campus sessions, meetups and sponsored events we run from 10 Dec, where the organizer is us or someone we know, and outside sponsors are the first thing we ask those events for. The next market is brand activations and store visits, where a door at a shop entrance turns the same contract into pay per walk-in.
Proof: `docs/MILESTONES.md`.

## Traction

**29. How many real users do you have?**
None outside the team yet, and we will not pretend otherwise. We finished the product this week; every check-in so far is the team's own testing or a judge at the Judges' desk. What we can show is the full loop working on chain, a load test, and a plan to bring our own events onto it from 10 Dec. Everything on `/traction` is computed from contract events and labels team-funded pools, so you can check this yourself.
Proof: https://showmark.vercel.app/traction, `apps/web/src/server/queries.ts` (`getTraction`).

**30. How much of the money is yours?**
All of it, today. The Judges' desk pool and every campaign so far were funded by the team, and `/traction` marks them team-funded because their sponsor address is one of our published team addresses. The day an outside sponsor funds a pool, it appears in the separate external column.
Proof: `team_funded` in the database schema, `TEAM_ADDRESSES`.

**31. Why might your transaction count be lower than your check-in count?**
The relayer batches every check-in waiting at the same moment into one `checkInBatch` and settles them with one `settleBatch`. In our testnet load test the relayer averaged 2.05 check-ins per transaction, so a busy door produces fewer transactions than presences. We report both.
Proof: EVIDENCE.md load test run 2.

**32. Did you script any check-ins or use bot wallets?**
Not on mainnet. Load tests ran on testnet only: 500 fresh passes, of which 359 reached our server from a slow home connection and all 359 were recorded on chain. On mainnet, team members check in only at events they really attend, and the Judges' desk is labelled as ours. The rule is in our project instructions because judges read the chain.
Proof: `CLAUDE.md` rule 4, `docs/qa/loadtest-2.txt`, EVIDENCE.md section 6.

## QIE integration

**33. Why QIE instead of a bigger chain?**
The primitive would work on any EVM chain, but QIE has the pieces in one place: a wallet with names, a stablecoin, a price feed, a DEX and a Safe, plus gas cheap enough to pay per person. Between 5 and 18 Nov the whole chain had only 16 to 56 active sending accounts a day, so every attendee we bring is a visible share of real activity. Our functions run in Mumbai next to QIE's RPC, and our community is here.
Proof: `docs/PHASE0.md` section 11, D-044.

**34. QIE Wallet has some odd behaviour. How did you handle it?**
We discover it through EIP-6963 by `me.qiewallet`, fall back to `window.qie`, and never trust `window.ethereum` or `isMetaMask`, which QIE Wallet also reports as true. Chain ids are compared as numbers, an empty `accountsChanged` counts as a disconnect because there is no disconnect event, and the page reloads on `chainChanged`. These quirks and our script budget on the check-in route are why we use viem directly instead of wagmi.
Proof: `apps/web/src/lib/wallet/eip6963.ts`, `apps/web/src/lib/wallet/wallet-store.ts`, D-008.

**35. Which integrations actually matter, and which are logos?**
All of them do a job. The vault reads QIE's name registry and the QIE/USDT feed on chain at settlement, escrow is held in native QIE or QUSDC, the Safe owns every contract and runs the sponsor console as a Safe App, QIEDEX funds a QUSDC campaign from QIE with price impact shown, every contract is verified on the explorer, and the MCP server is live at `/api/mcp`. What we did not integrate, QIE Pass and the ISO 20022 gateway, we say plainly: no partner keys and no public API.
Proof: integrations table in the README and `docs/SUBMISSION.md`.

## Originality

**36. How is this different from POAP, or the closest thing on QIE?**
A badge is a souvenir: it is usually claimed through a link or code that can travel well beyond the room, and it moves no money. Showmark makes the check-in itself the settlement trigger, with the door's signature, freshness on chain, per-person escrow payouts and refunds. The closest QIE project, Northeside's HostRewards, pays online league hosts from operator-posted Merkle roots; we pay for physical presence, per check-in, and pay the attendee too.
Proof: D-022, `docs/PHASE0.md` section 10.

**37. Quest platforms already pay people for actions. Why is this different?**
Quest platforms reward online actions that bots are built to complete at scale. Showmark rewards something expensive to fake, being physically at a door at a set time, with proof signed by the door and checked by the chain. And the money is a sponsor's escrow paid per verified person with the rest refunded, not a fixed prize pool for whoever finishes the tasks.
Proof: `docs/ARCHITECTURE.md` "Proof modes".

**38. Is any of this reused from another project or hackathon?**
No. The repository's first commit is from 19 Nov 2026, inside the build window, every contract was written in it, and the history is incremental and never rewritten. OpenZeppelin Contracts, viem and Next.js are dependencies, which the rules allow.
Proof: `git log --reverse` on https://github.com/Adwaitbytes/showmark.

## The team and the code

**39. How much of this did AI write, and can you explain it without it?**
We built with AI coding agents, which the FAQ encourages, and the README says so. Every decision is logged with its reason in DECISIONS.md, every "it works" has proof in EVIDENCE.md, and each area has a named owner who drilled on these questions: `[[FILL: owner per area]]`. Ask any of us to open a file and walk you through it.
Proof: README "How it was built", `docs/DECISIONS.md`.

**40. What is the weakest part of Showmark today?**
Two things. Traction: we have no outside users yet, and the next 90 days are about fixing that at our own events. Trust in the organizer: mode 1 can be relayed from inside the room, the organizer controls the door, and disputes go to our Safe. The fixes are mode 2 as the default for paid campaigns, arbitration by more than one party, WalletConnect for linking on phones, and a verified-identity tier if QIE's KYC data ever becomes readable on chain.
Proof: SECURITY.md, `docs/MILESTONES.md`.

## Drill log

One 20-minute drill per owner before the demo slot. The owner answers their section cold and a teammate asks follow-ups.

| Area | Questions | Owner | Drilled on |
|---|---|---|---|
| Contracts | 1 to 7, 11 | `[[FILL: name]]` | `[[FILL: date]]` |
| Security and relayer | 8 to 10, 12, 13 | `[[FILL: name]]` | `[[FILL: date]]` |
| Sybil and proof modes | 14 to 23 | `[[FILL: name]]` | `[[FILL: date]]` |
| Business and traction | 24 to 32 | `[[FILL: name]]` | `[[FILL: date]]` |
| QIE, originality and team | 33 to 40 | `[[FILL: name]]` | `[[FILL: date]]` |
