<div align="center">

<img src="apps/web/src/app/icon.png" width="84" alt="Showmark logo" />

# Showmark

### Sponsors pay only for people who actually show up.

Presence-conditional sponsorship on **QIE Mainnet**. A sponsor's budget sits in escrow, and it moves only when a real person checks in at a real door. Each check-in is a transaction anyone can open on the explorer.

[![Live on QIE Mainnet](https://img.shields.io/badge/QIE%20Mainnet-live%20since%2030%20Nov-d9432b?style=flat-square)](https://mainnet.qie.digital/address/0x2046359d5EB76Db1588538D38A0F6451d2e16e37)
[![Contracts verified](https://img.shields.io/badge/contracts-6%20of%206%20verified-1f7a4d?style=flat-square)](#live-on-qie-mainnet)
[![Foundry tests](https://img.shields.io/badge/Foundry-242%20tests%20passing-1f2328?style=flat-square)](#security)
[![Coverage](https://img.shields.io/badge/coverage-100%25%20lines%20and%20branches-1f7a4d?style=flat-square)](#security)
[![Audit](https://img.shields.io/badge/independent%20review-4%20rounds%2C%20GO-1f2328?style=flat-square)](packages/contracts/docs/AUDIT.md)
[![Owned by a Safe](https://img.shields.io/badge/owner-protocol%20Safe-3b5bdb?style=flat-square)](https://mainnet.qie.digital/address/0x0807AEdb08DC7c7A998CC7828E161859b7931FdE)

**[Try it from your phone](https://showmark.vercel.app/judges)** · **[Live app](https://showmark.vercel.app)** · **[Demo video, 2:53](https://www.youtube.com/watch?v=xfh9AH8fy9g)** · **[Pitch deck](https://showmark.vercel.app/deck)** · **[Traction, read from the chain](https://showmark.vercel.app/traction)** · **[Docs](https://showmark.vercel.app/docs)**

<br/>

<img src="docs/readme/check-in.jpg" alt="A phone checks in at the Judges' desk door screen. The stamp lands 7.3 seconds after opening the link, and the door count goes from 1 to 2." width="100%" />

<sub>A real check-in, recorded from the live product on QIE testnet before launch: 7.3 seconds from opening the door link to the stamp, with no wallet and no gas.</sub>

</div>

<br/>

## Contents

- [The problem](#the-problem)
- [What Showmark does](#what-showmark-does)
- [Try it in one minute](#try-it-in-one-minute)
- [Live on QIE Mainnet](#live-on-qie-mainnet)
- [How a check-in works](#how-a-check-in-works)
- [How presence is proven](#how-presence-is-proven)
- [How the money moves](#how-the-money-moves)
- [Architecture](#architecture)
- [QIE integrations](#qie-integrations)
- [Security](#security)
- [Performance and reliability](#performance-and-reliability)
- [The product](#the-product)
- [For builders: SDK, IPresence and MCP](#for-builders-sdk-ipresence-and-mcp)
- [Business model](#business-model)
- [Traction, honestly](#traction-honestly)
- [Roadmap: the next 90 days](#roadmap-the-next-90-days)
- [Tech stack](#tech-stack)
- [Repository](#repository)
- [Run it locally](#run-it-locally)
- [Documentation](#documentation)
- [Team and how it was built](#team-and-how-it-was-built)

<br/>

## The problem

Event sponsorship runs on trust. A brand pays a meetup, a campus club or a conference, and gets back a headcount on a slide. Nobody can check that number. Sponsors overpay for empty rooms, honest organizers can't prove their turnout, and attendees, the people the money is meant to reach, get nothing.

## What Showmark does

Showmark replaces the headcount with a receipt per person.

| Who | What they do | What they get |
|---|---|---|
| **Sponsor** | Locks a budget in QIE or QUSDC in an on-chain escrow and picks which events it pays for | A verified count of real people, each one a transaction. Every unspent token comes back |
| **Organizer** | Runs the event and puts up a door screen with a QR code that re-signs itself every 15 seconds | Paid per person who actually came, straight from escrow |
| **Attendee** | Points the phone camera at the door. No app, no wallet, no gas | A soulbound stamp in their passport and a share of the payout |

```mermaid
flowchart LR
  S["Sponsor<br/>locks a budget"] -->|"QIE or QUSDC"| V[("CampaignVault<br/>escrow on QIE")]
  D["Door screen<br/>QR re-signed every 15 s"] -->|"scan with any camera"| P["Attendee phone<br/>no wallet, no gas"]
  P -->|"three signatures"| R["Relayer<br/>pays the gas"]
  R -->|"record presence"| G["ShowmarkRegistry"]
  G -->|"soulbound stamp"| P
  R -->|"settle"| V
  V -->|"share"| P
  V -->|"share"| O["Organizer"]
  V -->|"1% fee"| F["Protocol Safe"]
  V -.->|"unspent, after the event"| S
```

<br/>

## Try it in one minute

The Judges' desk is a real event on QIE Mainnet with a team-funded pool, kept open for judges.

1. Open **https://showmark.vercel.app/judges** on a laptop. You'll see a QR code that changes every 15 seconds and a live count.
2. Point your **phone camera** at it and tap the link. Just the camera, no app.
3. In about 8 seconds you're checked in: a stamp lands in your passport, the count on the laptop goes up by one, and 0.001 QIE leaves the escrow, shared between you and the organizer.
4. Tap **Open my passport** to see the stamp and your reward. Tap any amount to open its transaction on the explorer.

Only have one device? Open the same link on your phone and tap **"Only have this phone? Check in here"**.

<table>
  <tr>
    <td width="50%"><img src="docs/readme/judges.jpg" alt="The Judges' desk door screen with a rotating QR code and the live count" /></td>
    <td width="50%"><img src="docs/readme/event.jpg" alt="The public event page for the Judges' desk showing the campaign that pays for it and the stamp attendees get" /></td>
  </tr>
  <tr>
    <td align="center"><sub><b>/judges</b>: the door screen. The code re-signs every 15 seconds</sub></td>
    <td align="center"><sub><b>/e/1</b>: the event page, with the campaign that pays for it</sub></td>
  </tr>
</table>

<br/>

## Live on QIE Mainnet

Deployed on **30 Nov 2026** at block [12285534](https://mainnet.qie.digital/block/12285534). Every contract is source-verified on the QIE explorer, and every ownable contract is owned by the protocol Safe.

| Contract | Role | Address |
|---|---|---|
| `ShowmarkRegistry` | Events, door keys, check-ins, streaks, pass-to-wallet links | [0x2046359d5EB76Db1588538D38A0F6451d2e16e37](https://mainnet.qie.digital/address/0x2046359d5EB76Db1588538D38A0F6451d2e16e37) |
| `PresenceStamp` | Soulbound ERC-1155 stamp, one token id per event | [0xABfc5B3DDd92aCE863411c765475c07beA6C0CAC](https://mainnet.qie.digital/address/0xABfc5B3DDd92aCE863411c765475c07beA6C0CAC) |
| `CampaignVault` | Sponsor escrow, settlement, splits, refunds, withdrawals | [0x770CbdEE09D350B24eC0dae1fd7c8a157d795E86](https://mainnet.qie.digital/address/0x770CbdEE09D350B24eC0dae1fd7c8a157d795E86) |
| `OrganizerBond` | Organizer stake, sponsor challenges, slashing | [0x21208fc9c78aE9a7e4395aA4913a2009346A2D87](https://mainnet.qie.digital/address/0x21208fc9c78aE9a7e4395aA4913a2009346A2D87) |
| `PresenceLens` | `IPresence` for any QIE contract | [0xDE847ce127531CAe2DFCC91ed320677E8336dFe8](https://mainnet.qie.digital/address/0xDE847ce127531CAe2DFCC91ed320677E8336dFe8) |
| `QieIdCheck` | Reads QIE's name registry for the QIE ID gate | [0xa7d998B8fE69A98617E535608A7016Ffc47dF86c](https://mainnet.qie.digital/address/0xa7d998B8fE69A98617E535608A7016Ffc47dF86c) |
| Protocol Safe | Owner of the four ownable contracts and fee recipient (Safe v1.4.1 on safe.qie.digital) | [0x0807AEdb08DC7c7A998CC7828E161859b7931FdE](https://mainnet.qie.digital/address/0x0807AEdb08DC7c7A998CC7828E161859b7931FdE) |

**Receipts you can open right now:**

| What happened | Transaction |
|---|---|
| First real check-in on mainnet, from a team member's phone (30 Nov, 23:10 IST) | [0xa849a177…be31](https://mainnet.qie.digital/tx/0xa849a17715d83094587e96b529115fb4711dc6342f09beaea0e190944caabe31) |
| Its payout from escrow, **in the same block** (12286745): 0.0396 QIE to the attendee, 0.0099 to the organizer, 0.0005 fee to the Safe | [0x2fb2d987…f87c](https://mainnet.qie.digital/tx/0x2fb2d987a359832287fad7f8d9867a805cd661f5b40517d2ea283393fc14f87c) |
| The Safe accepts ownership of the registry, stamp, vault and bond (1 Dec) | [registry](https://mainnet.qie.digital/tx/0x69e17a67ea5a8ce2e420bb321323a9a331bf64623214abe20bd4a90b6ca46731) · [stamp](https://mainnet.qie.digital/tx/0x546d0e807f82ff30ccae51b2fa5357eb181eb6111a77542f4a6de0f529c25065) · [vault](https://mainnet.qie.digital/tx/0x29ffda52b2c38942f3d4c32ae0852fc612b7e61976299c87a712defb5678fc3d) · [bond](https://mainnet.qie.digital/tx/0xaeab1564a0114a655fa100102c495b7d74f292466c8ee889546898b453c9da69) |
| Judges' desk pool, campaign 2: 0.001 QIE per check-in from a 0.2 QIE team-funded pool | [0x8cbaab98…a842](https://mainnet.qie.digital/tx/0x8cbaab98121b67dc24255520daf9b5e86d9f1b4f98f5569a6f2a5b6201a9a842) |

The full launch log, with every transaction, is in [docs/EVIDENCE.md](docs/EVIDENCE.md#mainnet-launch-30-nov-2026-2155-to-2215-ist).

<details>
<summary><b>QIE Testnet (chain 1983) deployment, used for every test before launch</b></summary>

<br/>

| Contract | Address |
|---|---|
| ShowmarkRegistry | [0xb97517a6Ab3E097a894949793Cf478c7C2485032](https://testnet.qie.digital/address/0xb97517a6Ab3E097a894949793Cf478c7C2485032) |
| PresenceStamp | [0x5104d466fbeFcA6062672C8Fd61AA45c48635818](https://testnet.qie.digital/address/0x5104d466fbeFcA6062672C8Fd61AA45c48635818) |
| CampaignVault | [0xb772A3786AD2b65eB648cE2eEf205Dc4F4Dc18b1](https://testnet.qie.digital/address/0xb772A3786AD2b65eB648cE2eEf205Dc4F4Dc18b1) |
| OrganizerBond | [0xC741Fd300f72b340BeE933b9BD09F68E589f56f5](https://testnet.qie.digital/address/0xC741Fd300f72b340BeE933b9BD09F68E589f56f5) |
| PresenceLens | [0x496c7D21B1Ec6A303e822Ca486D602Cb352D8050](https://testnet.qie.digital/address/0x496c7D21B1Ec6A303e822Ca486D602Cb352D8050) |
| QieIdCheck | [0xAb19A9469e4ed5f1F4531FB1D378f509CE17aB7a](https://testnet.qie.digital/address/0xAb19A9469e4ed5f1F4531FB1D378f509CE17aB7a) |

Testnet also has stand-ins for QUSDC, QIE's name registry and the QIE/USDT feed, because those exist only on mainnet. They are never deployed on mainnet.

</details>

<br/>

## How a check-in works

One scan, two transactions, usually in the same block. The attendee never sees a wallet popup or pays gas.

```mermaid
sequenceDiagram
  autonumber
  participant Door as Door screen
  participant Phone as Attendee phone
  participant Relayer as Relayer on Vercel
  participant Registry as ShowmarkRegistry
  participant Vault as CampaignVault

  Note over Door: Every 15 s, a fresh throwaway ticket key
  Door->>Door: Door key signs DoorPass for eventId, issuedAt, ticket
  Door-->>Phone: QR is a plain URL, the ticket private key rides in the fragment
  Note over Phone: First visit creates a local pass key
  Phone->>Phone: Pass key signs CheckIn for eventId, attendee, mode 1
  Phone->>Phone: Ticket key signs Ticket for eventId, attendee
  Phone->>Relayer: POST /api/relay/check-in with three signatures
  Relayer->>Relayer: Simulate, rate-limit, take the nonce lock, micro-batch
  Relayer->>Registry: checkInBatch
  Registry->>Registry: Verify all three EIP-712 signatures, door key window, pass age against block time, capacity
  Registry-->>Phone: Presence recorded once, soulbound stamp minted
  Relayer->>Vault: settleBatch with the next nonce
  Vault->>Registry: Read presence and its proof mode
  Vault->>Vault: Fee, attendee share, organizer share into claimable balances
  Phone-->>Phone: Stamp press animation, link to the transaction
```

**Presence and money are separate on purpose.** The registry never calls the vault, so no campaign problem (a paused vault, an empty budget, a stale price feed) can ever stop a person from being checked in. Settlement is permissionless and retryable inside a three-day grace period.

<br/>

## How presence is proven

A check-in carries three signatures, and the contract checks all of them against its own EIP-712 domain (name `Showmark`, version `1`, chain id and contract address), so nothing replays across events, contracts or chains.

```mermaid
flowchart TB
  subgraph DoorScreen["At the door"]
    DK["Door key<br/>authorized by the organizer<br/>for this event and time window"]
    TK["Ticket key<br/>new every 15 s<br/>lives only inside the QR"]
  end
  subgraph PhoneSide["On the phone"]
    PK["Pass key<br/>local to the phone"]
  end
  DK -->|"signs DoorPass(eventId, issuedAt, ticket)"| C{"ShowmarkRegistry<br/>checkIn"}
  TK -->|"signs Ticket(eventId, attendee)"| C
  PK -->|"signs CheckIn(eventId, attendee, mode)"| C
  C -->|"all three valid and fresh"| OK["Presence recorded once<br/>stamp minted"]
  C -->|"anything else"| NO["Rejected with a status code<br/>0 to 11"]
```

| Mode | How it works | What it proves | What it can't stop |
|---|---|---|---|
| **1. Rotating door QR** | The door re-signs a pass every 15 s with a throwaway ticket key. The chain rejects passes older than the event's `maxPassAge` | Someone saw the code at the door within the last minute or so. A pass read from a mined transaction admits nobody, because the ticket's private key never goes on chain (audit C-01) | Someone who can see the screen, in the room or through a live stream, sharing it within the pass window |
| **2. Door scans you** | Staff scan the attendee's code, and the door key signs an attestation bound to that one address. Works offline and queues | A specific pass was physically in front of the door staff | Needs staff with a phone or laptop at the door |

Each campaign sets `minProofMode`, so the sponsor decides how strong the proof must be before money moves. Because `CheckIn` commits to the mode, a mode 2 code can't be replayed as a weaker mode 1 presence (audit M-01). We write the limits down instead of hiding them: see [docs/SECURITY.md](docs/SECURITY.md#proof-of-presence-honestly).

<br/>

## How the money moves

```mermaid
stateDiagram-v2
  direction LR
  [*] --> Funded: createCampaign escrows the deposit
  Funded --> Paying: sponsor approves events, or an opted-in bonded organizer
  Paying --> Paying: each verified presence settles once
  Paying --> Ended: endsAt passes or the sponsor closes it
  Ended --> Grace: 3 day settlement grace
  Grace --> Refunded: refund returns every unspent token
  Refunded --> [*]
```

Every payout is computed on chain and credited as a claimable balance. Nothing is pushed to anyone; people withdraw (pull payments), and neither `refund` nor `withdraw` can ever be paused.

```
fee         = gross × feeBps / 10,000             (1% on mainnet, hard cap 5% in the contract)
toAttendee  = (gross − fee) × attendeeShareBps / 10,000
toOrganizer = gross − fee − toAttendee
```

**The first real mainnet payout, from [0x2fb2d987…f87c](https://mainnet.qie.digital/tx/0x2fb2d987a359832287fad7f8d9867a805cd661f5b40517d2ea283393fc14f87c):**

```mermaid
pie showData
  title 0.05 QIE released for one verified person
  "Attendee (80% after fee)" : 0.0396
  "Organizer" : 0.0099
  "Protocol fee (1%)" : 0.0005
```

| Pricing | How it pays | Safety |
|---|---|---|
| Fixed token amount | A set amount of QIE or QUSDC per person | ERC-20 deposits are credited by the actual balance change, so a fee-on-transfer token can't inflate a campaign |
| Dollar amount paid in QIE | Converted at the QIE/USDT oracle price at settlement time: `wei = mulDiv(usd6, 1e20, answer)` | A stale (over 48 h), non-positive, incomplete or future-dated round defers the payout with status 9. It never misprices |

<br/>

## Architecture

```mermaid
flowchart LR
  subgraph Phone["Attendee phone"]
    Pass["Pass key<br/>signs check-ins"]
    QW["QIE Wallet<br/>link and withdraw"]
  end
  subgraph Door["Door screen"]
    DK["Door key<br/>rotating QR"]
  end
  subgraph App["Showmark on Vercel, region bom1"]
    Relayer["Relayer<br/>simulate, batch, nonce lock"]
    Indexer["Indexer<br/>logs to Postgres"]
    API["Pages and API<br/>Next.js 16"]
    MCP["MCP server<br/>/api/mcp"]
  end
  subgraph Data["Data"]
    PG[("Neon Postgres")]
    KV[("Upstash Redis<br/>locks and rate limits")]
  end
  subgraph QIE["QIE Mainnet, chain 1990"]
    Registry["ShowmarkRegistry"]
    Stamp["PresenceStamp"]
    Vault["CampaignVault"]
    Bond["OrganizerBond"]
    Lens["PresenceLens"]
    IdCheck["QieIdCheck"]
    NameReg["QIE name registry"]
    Oracle["QIE/USDT oracle"]
    QUSDC["QUSDC"]
    Safe["Protocol Safe"]
  end
  DK -->|"signed QR"| Pass
  Pass -->|"signatures"| Relayer
  Relayer --> Registry
  Relayer --> Vault
  Registry -->|"mint"| Stamp
  Vault -->|"reads presence"| Registry
  Vault --> IdCheck --> NameReg
  Vault --> Oracle
  Vault --> QUSDC
  Vault <--> Bond
  Lens --> Registry
  QW -->|"withdraw"| Vault
  Safe -.->|"owns, pauses, sets fee"| Registry
  Safe -.-> Vault
  Safe -.-> Bond
  Indexer -->|"getLogs with RPC failover"| QIE
  Indexer --> PG
  Relayer --> KV
  API --> PG
  MCP --> PG
```

| Layer | What it does | Where |
|---|---|---|
| Contracts | Original Solidity 0.8.38, compiled for `shanghai` (QIE has no Cancun opcodes), no proxies, OpenZeppelin 5.1.0 as a dependency only | `packages/contracts/src` |
| Relayer | Dedicated key, relays only to the registry and the vault, simulates every call first, serializes nonces with a Redis lock, micro-batches check-ins, rate-limits per IP and per pass | `apps/web/src/server/relayer` |
| Indexer | Reads logs with failover across QIE's public RPC endpoints into Postgres. Catches up on every read, so it doesn't depend on a paid scheduler | `apps/web/src/server/indexer` |
| App and API | Next.js 16 on Vercel in Mumbai (bom1), next to QIE's Bengaluru RPC. Anything about money or presence comes from the chain | `apps/web/src/app` |
| SDK and MCP | The same reads and signing helpers for other builders and AI agents | `packages/sdk`, `packages/mcp` |

The full design is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and every decision with its reason (46 of them) is in [docs/DECISIONS.md](docs/DECISIONS.md).

<br/>

## QIE integrations

Showmark uses QIE where the product needs it, and every integration is real code you can open.

| QIE component | What it does in Showmark | Where in the code |
|---|---|---|
| **QIE Mainnet** (chain 1990) | All six contracts, every check-in and payout | `packages/contracts/src` |
| **Native QIE** | Default escrow token, organizer bonds, challenge deposits | `CampaignVault.sol`, `OrganizerBond.sol` |
| **QUSDC** | Stable escrow for sponsors who budget in dollars | `CampaignVault.sol`, sponsor console |
| **QIE Wallet** | Sign-in for organizers and sponsors, linking a pass, withdrawing. Found through EIP-6963 (`me.qiewallet`) with a `window.qie` fallback | `apps/web/src/lib/wallet` |
| **QIE ID names** | A campaign can pay only attendees whose linked wallet holds a `.qie` name; names show across the app | `QieIdCheck.sol`, `apps/web/src/server/qie` |
| **QIE/USDT oracle** | Dollar budgets paid in QIE at the settlement price, with a 48 h staleness limit that defers instead of mispricing | `CampaignVault.sol` |
| **QIEDEX** | Fund a QUSDC campaign from QIE through the router, with the price impact shown before you sign | `apps/web/src/app/(sponsor)`, `/api/dex/quote` |
| **Safe on safe.qie.digital** | Owns every contract and receives the fee; the sponsor console also runs as a Safe App so a treasury can fund campaigns | `script/Deploy.s.sol`, `apps/web/src/app/(sponsor)/sponsor/manifest.json` |
| **QIE Explorer** (Blockscout) | Every contract source-verified; every stamp and payout links to its transaction | `packages/contracts/script/verify.sh` |
| **QIE Wallet MCP** | Our read-only MCP server sits next to it, so agents can check verified reach before they pay | `packages/mcp` |

<br/>

## Security

> The contracts hold other people's money, so they were built to be boring: immutable, small, pull-paid, and checked by an independent reviewer who did not write them.

**Tests.** 242 Foundry tests: unit, fuzz (2,000 runs per fuzz test), a handler-based invariant suite (256 runs × 128 calls = 32,768 random calls per run, zero handler reverts even with fail-on-revert), audit regression tests and a mainnet fork test.

| Lines | Statements | Branches | Functions |
|:---:|:---:|:---:|:---:|
| **100%** (659/659) | **100%** (825/825) | **100%** (179/179) | **100%** (125/125) |

**The ten invariants**, each checked after every random call:

| # | Invariant |
|---|---|
| 1 | Presence is recorded at most once per event and person, with one stamp per presence |
| 2 | No vault state can make a check-in revert |
| 3 | Solvency: for every token, the vault's balance covers every campaign balance plus everything owed to people |
| 4 | A sponsor can always refund after the grace period, even while paused |
| 5 | Only a door key the organizer authorized, inside its validity window, can admit anyone |
| 6 | No signature replay across events, contracts or chains, no reuse of a harvested door pass, no mode swap |
| 7 | The fee never exceeds the 5% cap |
| 8 | A malicious receiver can't drain or double-claim (reentrancy) |
| 9 | No upgradeability, and pause never blocks refunds or withdrawals |
| 10 | A stale or non-positive price defers payment, never misprices it |

**Independent review, four rounds.** A separate reviewer that did not write the contracts tried to break them against the invariants and the threat model. Every finding ships with an exploit test, and every exploit is kept as a regression test that now asserts the attack fails. Final verdict: **go for mainnet.**

| Severity | Found | Status |
|---|:---:|---|
| Critical | 1 | Fixed. C-01: a mode 1 door signature in public calldata could admit unlimited remote passes. Fixed with per-rotation ticket keys |
| Medium | 4 | All fixed (mode binding, cumulative bond exposure, open-campaign opt-in, claim-sized challenges) |
| Low | 10 | Fixed, or documented as accepted with the reason |
| Info | 4 | Documented trust assumptions (QIE/USDT denomination, the QUSDC issuer, ticket key in the URL fragment, deploy guard) |

Full report: [packages/contracts/docs/AUDIT.md](packages/contracts/docs/AUDIT.md) · Threat model: [docs/SECURITY.md](docs/SECURITY.md) · Static analysis with a justification for every result: [packages/contracts/docs/slither.md](packages/contracts/docs/slither.md) · Gas report: [packages/contracts/docs/gas-report.txt](packages/contracts/docs/gas-report.txt)

**Trust, stated plainly.** The protocol Safe can pause, set the fee within the 5% cap (new campaigns only), change the stamp metadata URL and arbitrate bond challenges. It **cannot** move escrowed or claimable funds, and `renounceOwnership` is disabled so ownership can never be stranded. Bond arbitration is centralized in our Safe in v1, and a free QIE ID is a weak sybil filter on its own. Both are written down in [SECURITY.md](docs/SECURITY.md#trust-and-centralization).

**Off chain.** Secrets live only in environment variables, and gitleaks scans every commit before each push. Organizer and sponsor sessions use a wallet signature and an HttpOnly cookie signed with HMAC-SHA256. Every API boundary is validated with zod. The relayer holds gas money only, and can only submit calls that also pass every on-chain check.

<br/>

## Performance and reliability

| Measure | Result | Source |
|---|---|---|
| Scan to stamp, live product | **7.3 s** in the demo, **7.4 to 8.9 s** measured in Chrome | [EVIDENCE.md](docs/EVIDENCE.md) |
| Check-in and payout | Same block on mainnet (12286745) | [0xa849a177…](https://mainnet.qie.digital/tx/0xa849a17715d83094587e96b529115fb4711dc6342f09beaea0e190944caabe31), [0x2fb2d987…](https://mainnet.qie.digital/tx/0x2fb2d987a359832287fad7f8d9867a805cd661f5b40517d2ea283393fc14f87c) |
| Relayer load test (testnet) | **359 of 359** check-ins that reached the server recorded on chain, **0 lost** | [Load test, run 2](docs/EVIDENCE.md#6-relayer-load-test-run-2-19-nov-2026-1946-ist-testnet-event-11) |
| Server time to transaction hash | p50 **3.1 s**, p95 4.3 s, max 7.6 s, about 2 check-ins per transaction | same |
| Gas for one mainnet check-in and its payout | 116,600 + 218,379 gas, about **0.0004 QIE**, paid by the relayer | mainnet receipts |

<details>
<summary><b>Gas per action</b> (local chain run, <code>packages/contracts/docs/anvil-e2e.txt</code>)</summary>

<br/>

| Action | Gas |
|---|---:|
| Mode 1 check-in with ticket | 115,488 |
| Settle (first payout, cold storage) | 217,276 |
| Withdraw | about 46,000 |
| Link a wallet with one stamp relocation | 120,824 |
| Create an event | 82,021 |
| Create a campaign | 160,329 |

| Contract | Runtime size |
|---|---:|
| ShowmarkRegistry | 15,387 B |
| CampaignVault | 18,564 B |
| OrganizerBond | 7,498 B |
| PresenceStamp | 6,323 B |
| PresenceLens | 1,856 B |
| QieIdCheck | 550 B |

</details>

**Built not to lose a check-in.** If the network drops the relay's response, the phone checks the chain for its own presence and recovers on its own. The door works offline in mode 2 and submits its queue later, and each presence is dated by when it happened, not when it was sent.

<br/>

## The product

Four surfaces, one design language: a paper passport, ink stamps and receipts. Built mobile-first, with light and dark themes and a Hindi toggle on the attendee app.

<table>
  <tr>
    <td width="66%"><img src="docs/readme/home.jpg" alt="Showmark landing page: Sponsors pay only for people who actually show up, with a specimen check-in receipt" /></td>
    <td width="34%"><img src="docs/readme/home-mobile.jpg" alt="Showmark landing page on a phone" /></td>
  </tr>
  <tr>
    <td width="66%"><img src="docs/readme/traction.jpg" alt="The traction page, read from QIE Mainnet, separating team-funded pools from outside sponsors" /></td>
    <td width="34%"><img src="docs/readme/passport.jpg" alt="The attendee passport on a phone with the Judges' desk stamp" /></td>
  </tr>
</table>

| Surface | Routes | What you can do |
|---|---|---|
| **Attendee** | `/c/[token]`, `/pass`, `/pass/link`, `/pass/withdraw`, `/scan`, `/me` | Check in from the camera, see your passport, link QIE Wallet once, withdraw rewards |
| **Organizer** | `/organize`, `/organize/new`, `/organize/[eventId]`, `/door/[eventId]`, `/door/[eventId]/scan` | Sign in with QIE Wallet, create events, run the rotating door screen or scan attendees (mode 2), withdraw your share |
| **Sponsor** | `/sponsor`, `/sponsor/new`, `/sponsor/[campaignId]`, `/sponsor/[campaignId]/report` | Fund a campaign in QIE or QUSDC (or swap through QIEDEX), approve events, read a per-person report, refund what's left. Also runs as a Safe App |
| **Public** | `/`, `/e/[id]`, `/p/[id]`, `/traction`, `/deck`, `/docs`, `/privacy` | Event pages, public passports, chain-read traction, the pitch deck, guides for organizers and sponsors |
| **Team** | `/admin` (password protected) | First-party analytics with no cookies and no stored IP addresses, the check-in funnel, live mainnet balances and contract ownership |

<br/>

## For builders: SDK, IPresence and MCP

Showmark is a primitive, not just an app. Any QIE project can read or require real-world presence.

**Gate any QIE contract on real attendance.** Four functions, deployed at `PresenceLens`:

```solidity
interface IPresence {
    function hasAttended(uint256 eventId, address account) external view returns (bool);
    function attendedCount(address account, uint256[] calldata eventIds) external view returns (uint256);
    function streakOf(uint64 seriesId, address account) external view returns (uint32 current, uint32 best);
    function presenceKeyOf(address account) external view returns (address);
}

// From packages/contracts/src/examples/PresenceGatedMint.sol: one souvenir per person per event.
function claim(uint256 eventId) external returns (uint256 tokenId) {
    if (!presence.hasAttended(eventId, msg.sender)) revert NotAttended();
    address key = presence.presenceKeyOf(msg.sender); // a pass and its linked wallet count once
    if (claimed[eventId][key]) revert AlreadyClaimed();
    claimed[eventId][key] = true;
    tokenId = ++_lastTokenId;
    _mint(msg.sender, tokenId);
}
```

**TypeScript SDK** `@showmark/sdk` (85 tests): EIP-712 signers for every Showmark signature, the door QR codec, chain reads with RPC failover, the gasless relayer and typed errors.

```ts
import { ShowmarkClient } from "@showmark/sdk";

const showmark = new ShowmarkClient({ chain: 1990, addresses: { registry, vault, lens }, relayUrl: "https://showmark.vercel.app" });
const { txHash } = await showmark.checkIn({ doorPass: window.location.href, signer: passKey });
const attended = await showmark.hasAttended(1n, someWallet);
```

**React components** `@showmark/sdk/react`: `CheckInButton`, `PresenceBadge` and `DoorQR`, unstyled and accessible, with their state exposed as `data-state`.

**MCP server** (15 tests), read-only, so AI agents can check verified reach before they spend:

```bash
claude mcp add --transport http showmark https://showmark.vercel.app/api/mcp
```

Tools: `showmark_verified_reach`, `showmark_traction`, `showmark_list_events`, `showmark_get_event`, `showmark_get_campaign`, `showmark_get_passport`, `showmark_has_attended`.

Everything is documented with runnable examples in [docs/SDK.md](docs/SDK.md).

<br/>

## Business model

- **A 1% protocol fee on each settled presence**, paid to the protocol Safe. It is hard-capped at 5% in the contract and fixed per campaign at creation, so a sponsor's terms can't change under them.
- **We earn nothing on no-shows.** Our revenue only grows when real people show up, which is the same thing the sponsor is paying for.
- **Organizer bonds** let a sponsor open a campaign to any bonded organizer instead of approving events one by one, which is how this scales past hand-picked events.

<br/>

## Traction, honestly

Showmark went live on QIE Mainnet on 30 Nov 2026, and we haven't run a public event yet. So there are no outside users and no outside sponsors to report, and we won't pretend otherwise.

- The [traction page](https://showmark.vercel.app/traction) reads every number from the chain and shows team-funded pools apart from outside sponsors.
- The one real mainnet check-in so far is a team member at the Judges' desk, labelled as such.
- Hundreds of check-ins on testnet came from our own tests and a load test. They're labelled as tests, not users, everywhere they appear.

<br/>

## Roadmap: the next 90 days

From 10 Dec, every event we run maps to a milestone with an on-chain metric, so progress can be checked on the explorer instead of taken on our word. Plan: [docs/MILESTONES.md](docs/MILESTONES.md).

```mermaid
timeline
  title From first commit to QIE Mainnet, then real events
  19 Nov : Fresh repo and interfaces : Six contracts, 242 tests, four independent review rounds : Full app on testnet, relayer load test, organizer kits in English and Hindi
  30 Nov : Live on QIE Mainnet with all six contracts verified : First real check-in and its payout in the same block
  1 Dec : Protocol Safe owns the contracts
  10 Dec to 8 Jan : Days 1 to 30, first real events and outside sponsors
  9 Jan to 10 Mar : Days 31 to 90, recurring series and open campaigns
```

| Milestone | Type | Measured on chain by |
|---|---|---|
| Wallet growth | Committed | `WalletLinked` events, and wallets whose first QIE transaction came through Showmark |
| Transaction volume | Committed | Transactions to the Showmark contracts and `gross` in `Settled` events |
| Recurring users | Committed | People in `CheckedIn` for two or more events, and series streaks |
| Active monthly usage | Committed | Distinct attendees and organizers in the trailing 30 days |
| Merchants | Stretch | Outside sponsors whose campaigns settled at least one presence |
| Revenue | Stretch | The `fee` field of `Settled` for outside sponsors, paid to the protocol Safe |

<br/>

## Tech stack

| Area | Choice |
|---|---|
| Contracts | Solidity 0.8.38, Foundry, OpenZeppelin 5.1.0, EVM `shanghai` |
| App | Next.js 16.4 (App Router, Cache Components), React 19.3, TypeScript strict, Tailwind CSS 4.3 |
| Chain client | viem 2.58, EIP-712 everywhere |
| Data | Neon Postgres with Drizzle ORM, Upstash Redis for nonce locks and rate limits |
| Validation | zod 4 at every boundary |
| Hosting | Vercel, Fluid Compute in Mumbai (bom1) |
| Testing | Foundry (unit, fuzz, invariant, fork), Vitest (353 app tests), Playwright end to end, PGlite for database tests |
| Agents | Model Context Protocol server, `@showmark/mcp` |

<br/>

## Repository

```
showmark/
├── apps/web/                 Next.js app: landing, attendee app, organizer console and door screen,
│   ├── src/app/              sponsor console, public pages, admin, API routes
│   ├── src/server/           relayer, indexer, queries, sessions, analytics
│   ├── src/lib/              check-in state machine, wallet discovery, door QR
│   └── e2e/                  Playwright journeys
├── packages/contracts/       Foundry project
│   ├── src/                  ShowmarkRegistry, PresenceStamp, CampaignVault, OrganizerBond, PresenceLens, QieIdCheck
│   ├── test/                 unit, fuzz, invariant handler, audit regressions
│   ├── script/               Deploy.s.sol, verify.sh, e2e-anvil.sh
│   ├── deployments/          1983.json (testnet), 1990.json (mainnet)
│   └── docs/                 AUDIT.md, slither.md, gas report
├── packages/sdk/             @showmark/sdk and React components, with runnable examples
├── packages/mcp/             read-only MCP server
├── scripts/                  mainnet launch, environment switch, secret-scanned push
└── docs/                     architecture, security, decisions, evidence, launch kit
```

<br/>

## Run it locally

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local       # fill in your own values

# Contracts
cd packages/contracts
forge test                                         # unit, fuzz and invariant tests
forge coverage --report summary --no-match-coverage "(test|script)/"
script/e2e-anvil.sh                                # deploy and run a full flow on a local chain

# App
cd ../..
pnpm --filter web test                             # Vitest
pnpm --filter "web..." build
pnpm --filter web dev                              # http://localhost:3000
```

Deploying your own copy: [packages/contracts/README.md](packages/contracts/README.md#deploy). On mainnet the deploy script refuses to run without a Safe as the owner.

<br/>

## Documentation

| Document | What's in it |
|---|---|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | The whole design: pieces, check-in step by step, identity, money |
| [SECURITY.md](docs/SECURITY.md) | Threat model, invariants, proof limits, trust and centralization, audit table |
| [AUDIT.md](packages/contracts/docs/AUDIT.md) | Four review rounds, every finding with its exploit test and fix |
| [Contracts README](packages/contracts/README.md) | Contract by contract, status codes, payout maths, trust assumptions, deploy and verify |
| [EVIDENCE.md](docs/EVIDENCE.md) | Proof for every "it works": transactions, test runs, journeys on real viewports, load test |
| [DECISIONS.md](docs/DECISIONS.md) | 46 decisions, each with its reason |
| [SDK.md](docs/SDK.md) | SDK, React components, IPresence and MCP, with runnable examples |
| [JUDGE_QA.md](docs/JUDGE_QA.md) | The hardest questions about contracts, security, sybil resistance, business model and traction, answered with pointers to the code |
| [Organizer playbook](docs/ORGANIZER_PLAYBOOK.md) · [हिंदी](docs/ORGANIZER_PLAYBOOK.hi.md) | How to run a Showmark event, in English and Hindi |
| [MILESTONES.md](docs/MILESTONES.md) | The 90-day plan with on-chain metrics |

<br/>

## Team and how it was built

**Adwait Keshari** ([@Adwaitbytes](https://github.com/Adwaitbytes)): product, protocol, app and launch.

Showmark was built from a fresh repository during QIE Hackathon 3.0, starting 19 Nov 2026, with **AI-assisted development** (which the hackathon FAQ allows). Every contract was written for this project; OpenZeppelin is used as a dependency only. The history is honest: 270+ small commits, never squashed or rewritten, so you can follow the build step by step. Every architectural choice is recorded with its reason in [DECISIONS.md](docs/DECISIONS.md), and every claim that something works has its proof in [EVIDENCE.md](docs/EVIDENCE.md).

<div align="center">

<br/>

**[Check in at the Judges' desk →](https://showmark.vercel.app/judges)**

<sub>Showmark · presence-conditional sponsorship on QIE</sub>

</div>
