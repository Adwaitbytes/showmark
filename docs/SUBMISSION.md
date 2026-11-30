# Submission pack

Everything needed to fill the QIE Hackathon 3.0 submission form, ready to paste. Refreshed on 30 Nov 2026, deadline day. Yathu submits from the team's registered account; agents only draft. The step-by-step plan for tonight is `docs/SUBMIT_TONIGHT.md`.

Showmark is deployed on QIE Mainnet (chain 1990) since 30 Nov 2026, 22:00 IST, deploy block 12285534; addresses are from `packages/contracts/deployments/1990.json`. The `[[FILL: ...]]` placeholders left need a person: the team roster, the video link and the handles.

Anything we cannot link to the chain or the repo stays out. We have no real users yet, and the text says so.

## Dates (IST)

| When | What |
|---|---|
| Mon 30 Nov, evening | Mainnet deploy as soon as the Safe and funds exist, then the submission is entered |
| Tue 1 Dec, 03:30 | Our own hard stop for pressing "Submit Project" |
| Tue 1 Dec, 04:29 (Mon 30 Nov, 23:59 CET) | Official deadline |
| 1 to 5 Dec | Demo week |
| 10 Dec | Winners and the first 50 percent of prizes |

The form can be edited after submitting (it has an update path, and the success screen says the submission can be managed from the profile page). So we submit as soon as the required fields are ready and edit once mainnet addresses exist, rather than wait.

## Where the fields come from

The submit page renders in the browser after sign-in. The field list was read from its client bundle (`/_next/static/chunks/app/submit/page-305917d21a78ae91.js`) on 19 Nov 2026, and `docs/PHASE0.md` section 10 confirms the same five-step form. Mandatory items come from the FAQ answers on the home page.

- FAQ, mandatory: mainnet deployment, open-source smart contracts, live public app, public repository, demo video, documentation and team presentation. Testnet-only projects are not eligible.
- Home page quickstart: GitHub repository, live demo URL, deployed contract address and track.
- Terms: built on or integrating QIE, original work from the hackathon period, a working demo, source on GitHub, comprehensive documentation, a valid QIE wallet address, one project per team, everyone 18 or older.
- Not stated anywhere public: video length or format, whether one project can win several awards, how Most Traction and Community Choice are decided, and what counts as a student team.

The form has no field for contract addresses, team members, student status or the presentation, so all four go into the description and the README.

## The form, step by step

### Step 1 of 5: Basic info

**Team Name** (required)

```
[[FILL: registered team name]]
```

**Project Name** (required)

```
Showmark
```

**Project Category** (required, single choice)

Choose **Consumer Apps & Social** by its visible label. The form stores that option as `gaming`, and stores "Commerce & Real World" as `social` (docs/DECISIONS.md D-016). After submitting, open the dashboard and check that the category reads "Consumer Apps & Social". If it shows anything else, email info@qie.digital the same night.

**Project Description** (required, free text, no length limit found in the form code)

Paste the full version. If the form rejects it for length, paste the short version; the README carries everything.

Full version:

```
Showmark: sponsors pay only for people who actually show up.

Showmark is presence-conditional sponsorship on QIE Mainnet. A sponsor locks a budget in native QIE or QUSDC in escrow. An organizer runs a real event with a door screen that shows a signed QR code, re-signed every 15 seconds. Attendees scan it with their phone camera and check in with one tap, with no wallet, no app and no gas, because our relayer pays. Each check-in records presence on chain, puts a soulbound stamp in the attendee's passport, and releases the agreed amount from escrow, split between the organizer and the attendee. Whatever nobody earns goes back to the sponsor, so every headcount a sponsor used to take on trust becomes a transaction they can open on the explorer.

How presence is proven. Mode 1 is the rotating door QR: every rotation carries a throwaway ticket key that exists only inside the QR, and the contract checks three signatures (attendee, door, ticket) and the pass age against block time, so a door pass read from the chain or an old photo admits nobody. Mode 2 is "door scans you": staff scan the attendee's code and the door key signs an attestation bound to that one person, which also works offline. Each campaign chooses the minimum mode it pays for. We state the limits in SECURITY.md: someone who can see the door screen, in the room or through a live stream, can still share it within the pass window, bond arbitration is centralized in our Safe in v1, and a free QIE ID is a weak sybil filter on its own.

Measured on the production app: 7.4 to 8.9 seconds from opening the door code to a confirmed stamp, in Chrome, against the audited contracts on QIE testnet. A relayer load test recorded every one of the 359 check-ins that reached the server, with a median of 3.1 seconds to a transaction hash.

Security: original, immutable contracts whose owner is the protocol Safe. 242 Foundry tests with 100 percent line and branch coverage, fuzz tests and a handler-based invariant suite for all ten invariants (solvency, one presence per person per event, refunds and withdrawals that work even while paused). An independent review over four rounds found one critical, four medium and a set of low issues; every one is fixed or documented with a regression test, and the final verdict is go for mainnet (packages/contracts/docs/AUDIT.md).

QIE integration: QIE Wallet for sign-in, linking a pass and withdrawing (EIP-6963 discovery by me.qiewallet); QIE ID names, read from QIE's name registry, as an optional on-chain gate at settlement and as names across the app; native QIE and QUSDC for escrow; the QIE/USDT oracle for dollar budgets paid in QIE with a 48 hour staleness limit that defers payment instead of mispricing; QIEDEX to fund a QUSDC campaign from QIE through the router; a Safe on safe.qie.digital that owns every contract, with the sponsor console running as a Safe App; every contract source-verified on the QIE explorer; and a read-only MCP server so agents can query verified reach next to the QIE Wallet MCP. The README has the full table with the file for each one.

Business model: a protocol fee of 1 percent on each settled presence, paid to the protocol Safe, hard-capped at 5 percent in the contract and fixed per campaign when it is created. We earn nothing on no-shows.

Traction, honestly: the product was finished this week and we have not run a public event yet, so there are no outside users or outside sponsors to report. Everything on our traction page is read from the chain and labels team-funded pools apart from outside sponsors. What you can check today is the Judges' desk, a real event on QIE Mainnet paid from a team-funded pool: open it on a laptop, scan it with your phone, and you will have a stamp and a small payout in about 8 seconds. Our 90-day plan from 10 Dec maps our event calendar to four milestone types, each with an on-chain metric (docs/MILESTONES.md).

Try it: https://showmark.vercel.app/judges
Live app: https://showmark.vercel.app
Traction, read from the chain: https://showmark.vercel.app/traction
Team presentation: https://showmark.vercel.app/deck
Repository: https://github.com/Adwaitbytes/showmark
Demo video: https://www.youtube.com/watch?v=xfh9AH8fy9g
MCP server: claude mcp add --transport http showmark https://showmark.vercel.app/api/mcp
Docs: README, docs/ARCHITECTURE.md, docs/SECURITY.md, docs/JUDGE_QA.md, docs/SDK.md, and an organizer playbook in English and Hindi.

QIE Mainnet contracts (chain 1990, explorer https://mainnet.qie.digital, deploy block 12285534):
ShowmarkRegistry 0x2046359d5EB76Db1588538D38A0F6451d2e16e37
PresenceStamp 0xABfc5B3DDd92aCE863411c765475c07beA6C0CAC
CampaignVault 0x770CbdEE09D350B24eC0dae1fd7c8a157d795E86
OrganizerBond 0x21208fc9c78aE9a7e4395aA4913a2009346A2D87
PresenceLens 0xDE847ce127531CAe2DFCC91ed320677E8336dFe8
QieIdCheck 0xa7d998B8fE69A98617E535608A7016Ffc47dF86c
Protocol Safe 0x0807AEdb08DC7c7A998CC7828E161859b7931FdE (pending owner of the registry, stamp, vault and bond until it signs acceptOwnership; also the fee recipient)
All six contracts are source-verified on the explorer.

Earlier evidence in docs/EVIDENCE.md was gathered on the same code on QIE testnet (chain 1983):
ShowmarkRegistry 0xb97517a6Ab3E097a894949793Cf478c7C2485032
PresenceStamp 0x5104d466fbeFcA6062672C8Fd61AA45c48635818
CampaignVault 0xb772A3786AD2b65eB648cE2eEf205Dc4F4Dc18b1
OrganizerBond 0xC741Fd300f72b340BeE933b9BD09F68E589f56f5
PresenceLens 0x496c7D21B1Ec6A303e822Ca486D602Cb352D8050
QieIdCheck 0xAb19A9469e4ed5f1F4531FB1D378f509CE17aB7a

Team: [[FILL: names and roles]]. Students: [[FILL: which members are students, and their colleges]].

How we built it: Showmark was built during QIE Hackathon 3.0 with AI-assisted development, which the hackathon FAQ encourages. [[FILL: final AI statement from the section below, once the team confirms it]]
```

Short version (use only if the full one is rejected):

```
Showmark is presence-conditional sponsorship on QIE Mainnet: sponsors lock QIE or QUSDC in escrow, attendees check in at real events by scanning a rotating signed door QR with no wallet and no gas, and each verified presence pays the organizer and the attendee from escrow, with unspent budget returned to the sponsor. Uses QIE Wallet, QIE ID, QIE, QUSDC, the QIE/USDT oracle, QIEDEX and a Safe. 242 tests, 100 percent coverage, four audit rounds. No outside users yet; try the Judges' desk at https://showmark.vercel.app/judges. Mainnet registry 0x2046359d5EB76Db1588538D38A0F6451d2e16e37, vault 0x770CbdEE09D350B24eC0dae1fd7c8a157d795E86. Deck https://showmark.vercel.app/deck. Video https://www.youtube.com/watch?v=xfh9AH8fy9g.
```

### Step 2 of 5: Links

**LinkedIn Profile** (optional)

```
[[FILL: team lead's LinkedIn URL, or leave empty]]
```

**Project Website**

```
https://showmark.vercel.app
```

**GitHub Repository** (required)

```
https://github.com/Adwaitbytes/showmark
```

**Product Video URL** (required)

```
[[FILL: YouTube URL of the demo video, public or unlisted, built from docs/DEMO_SCRIPT.md]]
```

### Step 3 of 5: Social (all optional)

**Twitter/X Handle**

```
[[FILL: Showmark or team X handle, or leave empty]]
```

**Discord Username**

```
[[FILL: team lead's Discord username, or leave empty]]
```

**Telegram Handle**

```
[[FILL: Showmark or team Telegram handle, or leave empty]]
```

### Step 4 of 5: Wallet (required before the submit button works)

**QIE Wallet Address**

```
[[FILL: the team's QIE Wallet address for this submission, for example the wallet Yathu controls for prize payouts]]
```

- Do not use the deployer (`0xA8C849C243BA940102d2deB99971e4c713411926`) or the relayer (`0xAaca310b66413Ebbf240b59dFE75Fb873d903660`). Their keys live only in `.env.local` and never touch a web page.
- The "Connect QIE Wallet" button calls `window.ethereum`. Disable every other wallet extension first, or type the address by hand.
- Press "Verify Wallet" and wait for "Verified". In the current form code this asks for no signature, so no popup is expected.

### Step 5 of 5: Review

Read every field once, press "Submit Project", and screenshot the success screen and the dashboard entry for `docs/EVIDENCE.md`.

## Track choice

We submit under **Consumer Apps & Social**.

The track's own examples are communities, loyalty, identity and monetization, and Showmark's everyday user is a person at a community event collecting stamps in a passport, building streaks and showing a `.qie` name, so this is where the product lives. Commerce & Real World (ticketing, merchant payments) is the fallback, because the sponsor side and the store-visit roadmap are commerce. DeFi and AI agents are crowded with payments and x402 projects according to our competitor scan, and Developer Infrastructure would undersell a consumer product, even though `IPresence`, the SDK and the MCP server would fit there. The closest project on chain, Northeside's HostRewards, pays online league hosts per returning player from operator-posted Merkle roots; Showmark differs in physical presence proven by door signatures, per-presence settlement on chain, and attendee payouts (D-022).

The category only decides the $500 category award. The overall places and the three special awards are listed separately. `[[FILL: answer from the QIE team on whether one project can win several awards, and how Best Student Team is decided]]`

## Integrations table

For the README and for judges. Status is what is true today; "mainnet" rows go live with `scripts/mainnet-launch.sh`.

| QIE component | What it does in Showmark | Where in the code | Status |
|---|---|---|---|
| QIE Mainnet and native QIE | All contracts on chain 1990. Native QIE is the default escrow token and the organizer bond; the relayer pays every attendee's gas | `packages/contracts/src/`, `apps/web/src/server/relayer/` | Live on mainnet since 30 Nov, deploy block 12285534 |
| QIE Wallet | First-class wallet: EIP-6963 discovery by `me.qiewallet`, fallback `window.qie`, sign-in for organizers and sponsors, linking a pass, withdrawing. Mobile linking through WalletConnect is next (D-021) | `apps/web/src/lib/wallet/` | Live in the browser extension |
| QIE ID names | Campaigns can pay only attendees whose linked wallet holds a `.qie` name, read from QIE's name registry (`userDomain`) through a never-reverting adapter, not from Zone balances (D-018). Names show across the app | `packages/contracts/src/QieIdCheck.sol`, `apps/web/src/server/qie/` | Live |
| QUSDC | Stable escrow for sponsors who already hold it; deposits credited by the actual balance change | `packages/contracts/src/CampaignVault.sol`, sponsor console | Live |
| QIE/USDT oracle | Budgets set in dollars and paid in QIE at the price at settlement; a round older than 48 hours, non-positive or malformed defers payment instead of mispricing | `packages/contracts/src/CampaignVault.sol` | Live |
| QIEDEX | Fund a QUSDC campaign from QIE through the router, with price impact shown | `apps/web/src/app/(sponsor)/`, `/api/dex/quote` | Live |
| Safe on safe.qie.digital | Owns every contract (pause, fee within the 5 percent cap, stamp URL, bond arbitration). The deploy script refuses mainnet without a Safe. The sponsor console runs as a Safe App | `packages/contracts/script/Deploy.s.sol`, `apps/web/src/app/(sponsor)/sponsor/manifest.json`, `apps/web/next.config.ts` | Safe `0x0807AEdb08DC7c7A998CC7828E161859b7931FdE`, pending owner of all four Ownable contracts until it signs acceptance |
| QIE explorer (Blockscout) | Every contract source-verified; every stamp and payout links to it; the chain's daily transactions feed the share shown on `/traction` | `packages/contracts/script/verify.sh`, `apps/web/src/server/queries.ts` | Verified on testnet |
| QIE RPC endpoints | Reads and writes through a viem fallback transport; functions run in Mumbai next to the RPC (D-044) | `apps/web/src/lib/chain/clients.ts` | Live |
| Showmark MCP next to the QIE Wallet MCP | Read-only MCP server for verified reach, events and campaigns: `claude mcp add --transport http showmark https://showmark.vercel.app/api/mcp` | `packages/mcp/`, `/api/mcp` | Live |

Not integrated, and why: QIE Pass KYC needs partner keys we do not have, KYC status and trust scores are not readable on chain (Phase 0 section 4), and the ISO 20022 gateway has no public endpoint documentation.

## AI-assisted development statement

For the README "How it was built" section and the last paragraph of the description. The team reads it and edits it until every sentence is exactly true. `[[FILL: team confirms this statement is accurate]]`

```
Showmark was built during QIE Hackathon 3.0 by [[FILL: team name]] with AI-assisted development, which the hackathon FAQ encourages. We used AI coding agents (Claude Code) to write code, tests and documentation from our own product brief, design direction and decisions, which are logged with their reasoning in docs/DECISIONS.md. Every contract was written for this project in this repository during the hackathon; OpenZeppelin Contracts, viem and Next.js are used only as dependencies. Each part of the system has a named owner on the team who reviewed it and can explain it to a judge: [[FILL: owner per area]]. The commit history is incremental and has never been rewritten, starting from the first commit on 19 Nov 2026. Our answers to the 40 hardest questions about the code are in docs/JUDGE_QA.md.
```

## Mandatory items checklist

| Requirement (source) | Where it is | Done |
|---|---|---|
| Mainnet deployment (FAQ) | Contract addresses above, verified on mainnet.qie.digital, recorded in `docs/EVIDENCE.md` | Yes: https://mainnet.qie.digital/address/0x2046359d5EB76Db1588538D38A0F6451d2e16e37 |
| Open-source smart contracts (FAQ) | `packages/contracts/` in the public repo, verified source on the explorer | Yes |
| Live public app (FAQ) | https://showmark.vercel.app | Yes `[[FILL: confirm the production app reads chain 1990 before submitting]]` |
| Public repository (FAQ) | https://github.com/Adwaitbytes/showmark | Yes |
| Demo video (FAQ) | `https://www.youtube.com/watch?v=xfh9AH8fy9g` | `[[FILL: yes once uploaded]]` |
| Documentation (FAQ, Terms) | README, ARCHITECTURE, SECURITY, JUDGE_QA, SDK, organizer playbooks, contracts README and AUDIT | Yes |
| Team presentation (FAQ) | https://showmark.vercel.app/deck | Yes, team slide `[[FILL: roster]]` |
| Deployed contract address (home page) | In the description and the README | Yes |
| Track (home page) | Consumer Apps & Social | Yes |
| Valid QIE wallet address (Terms) | Step 4 of the form | `[[FILL: yes once verified]]` |
| Everyone 18 or older, one project per team (Terms) | Confirmed by Yathu | `[[FILL: confirmed]]` |
