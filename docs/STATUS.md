# Status

Updated 30 Nov 2026, 23:20 IST. Read this first to catch up in two minutes.

**Deadline tonight: 23:59 CET = 04:29 IST, 1 Dec.** Showmark is live on QIE Mainnet. The first real check-in and payout landed at 23:10 IST.

## Where we are

| Area | State |
|---|---|
| Contracts | Live on QIE Mainnet (chain 1990) since 22:05 IST, all six source-verified. Four audit rounds, verdict go for mainnet. 242 tests, 100% coverage |
| Ownership | Registry, stamp, vault and bond: `pendingOwner` is the protocol Safe `0x0807…1FdE`; the deployer stays owner until the Safe signs `docs/safe/accept-ownership-1990.json` |
| Judges' desk | Live on mainnet at /judges (event 1). Campaign 2 pays 0.001 QIE per check-in from a 0.2 QIE team-funded pool (about 200 people). Campaign 1 (0.05 QIE) closed; refundable after 3 days |
| Real check-ins on mainnet | 1, by a team member's phone (EVIDENCE.md) |
| App | https://showmark.vercel.app reads mainnet |
| Demo video | v5, 2:52, with the mainnet launch scene. Uploading to YouTube |
| Submission form | Steps 1 and 2 filled in Chrome, waiting on the YouTube link |
| Admin analytics | Password-protected `/admin` dashboard being built (first-party, no cookies, no raw IPs) |

## Blocked, and on whom

- Safe acceptance: Yathu signs the batch in safe.qie.digital Transaction Builder. His wallet `0xb497…bc12` has 0 QIE for gas.
- Real events and outside sponsors: after the deadline (milestone plan from 10 Dec).

## Wallets (mainnet)

| Role | Address | Balance at 23:19 IST |
|---|---|---|
| Deployer | 0xA8C849C243BA940102d2deB99971e4c713411926 | 1.784 QIE |
| Relayer | 0xAaca310b66413Ebbf240b59dFE75Fb873d903660 | 0.9996 QIE |
| Protocol Safe | 0x0807AEdb08DC7c7A998CC7828E161859b7931FdE | fee recipient |

Keys live in `.env.local` only.

## Links

- App: https://showmark.vercel.app
- Repo: https://github.com/Adwaitbytes/showmark
- Vercel project: showmark (team adwaitbytes-projects), root `apps/web`

## Next

1. Finish the YouTube upload, put the link in the form and SUBMISSION.md, submit after Yathu's yes.
2. Ship the admin dashboard once its tests and build pass.
3. Safe acceptance once Yathu's wallet has gas.
