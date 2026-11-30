# Showmark demo video

`showmark-demo.mp4`: 1920 x 1080, 30 fps H.264 with AAC 192 kbps audio, 2:52 (172.5 s). Gemini TTS voiceover (voice Sulafat, script in `voiceover.md`) mixed to -16 LUFS integrated with a true peak of -1.9 dBTP, a synthesized stamp thud as the stamp lands, and burned-in captions of the spoken words (`showmark-demo.srt` has the same cues for YouTube). Built with HyperFrames from real screen recordings of https://showmark.vercel.app and the QIE testnet explorer, captured with Playwright on 30 Nov 2026 around 19:00 IST. The video file is not committed; upload it to YouTube from a local render.

## Shot list as built

| Time | Scene | What is on screen | Source |
|---|---|---|---|
| 0:00 | title | Seal, wordmark and the one-line pitch, on screen within a second | Title card |
| 0:06 | problem | Deck slide 1, then a push into the crossed-out headcount | Screenshot of `/deck` |
| 0:15 | pitch | Landing hero, then the four steps, with slow push-ins | Recording of `/` |
| 0:28 | door | The Judges' desk with its rotating code, then a 390 x 844 phone opening a fresh door link. A timer counts from opening the link to the stamp (7.3 s), the phone scales up as the stamp lands, and the desk count goes from 1 to 2 | Recordings of `/judges` and the phone, made in the same run (`scripts/record-checkin.mjs`) |
| 0:54 | explorer | The check-in `0xec4d8c…87b1` on ShowmarkRegistry, then the payout `0x43d58c…d1b3` on CampaignVault, both in block 10065624, with the block and contract rows ringed | Screenshots of testnet.qie.digital |
| 1:07 | sponsor | Campaign 2 "Judges' desk pool": verified people paid, settled, left in escrow, terms and payouts | Recording of `/sponsor/2` |
| 1:19 | passport | The same phone's passport with the new stamp | Phone recording, continued |
| 1:31 | diagram | "Three signatures in, one stamp and one payout out" | Screenshot of `/deck` slide 4 |
| 1:40 | traction | `/traction` holding on its own sentence: 799 test check-ins on QIE Testnet from our journey tests and a 500 pass load test, not users, with real events starting on mainnet | Recording of `/traction` |
| 1:53 | integrations | The "Built on QIE" section of the landing page | Recording of `/` |
| 2:08 | security | 242 tests (rerun 30 Nov), 100 percent line and branch coverage, four independent review rounds | Title card from README and SECURITY.md |
| 2:19 | mainnet | The verified ShowmarkRegistry on mainnet.qie.digital, then the mainnet Judges' desk (event 1, count 0), tagged "QIE Mainnet, chain 1990". Read-only page loads, no transactions | `scripts/record-mainnet.mjs` |
| 2:32 | plan | The 90-day plan from MILESTONES.md | Title card |
| 2:43 | end | Pitch, Judges' desk URL, app URL and repo URL | Title card |

The check-in shown is real: testnet check-in [0xec4d8cd3…87b1](https://testnet.qie.digital/tx/0xec4d8cd34a44ea9a927c6986b721903b141f156aa15b03fc1e69a7e901c887b1), settled in [0x43d58c59…d1b3](https://testnet.qie.digital/tx/0x43d58c594e7cd2a54fa208e78d5bca3d1ae8bbd26c7928011e49c6e5f015d1b3) (0.006 QIE to the attendee, 0.004 QIE to the organizer, campaign 2).

Left out on purpose: every shot in `docs/DEMO_SCRIPT.md` that needs real event footage (S1, S2, S4a, S5a, S10), the explorer's Logs tab (it fails to load on testnet, so the details view is shown), and the QIE Wallet linking step (it needs a real wallet extension).

## Rebuild

From `docs/video`, with Node, ffmpeg and the Playwright install in `apps/web`:

```
node scripts/record-checkin.mjs      # real testnet check-in: desk + phone recordings into rec/checkin
node scripts/record-pages.mjs        # landing, sponsor, traction, integrations recordings into rec/pages
node scripts/record-explorer.mjs     # explorer screenshots; update the two hashes first if you re-record the check-in
node scripts/record-mainnet.mjs      # read-only mainnet explorer page and the mainnet Judges' desk
node scripts/record-deck.mjs         # /deck slide screenshots into rec/probe (plus section offsets for the scroll targets)
scripts/cut-clips.sh                 # trims rec/ into project/assets/clips and stills, and synthesizes the stamp thud
node scripts/make-voice.mjs          # voice clips into project/assets/voice (needs GEMINI_API_KEYS in the repo's .env.local)
node scripts/build-compositions.mjs  # writes project/index.html, compositions/ and the captions
cd project && npx hyperframes check && npx hyperframes render --quality delivery --video-frame-format png -o ../rec/master.mp4
cd .. && ffmpeg -i rec/master.mp4 -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null -   # measure, then pass the numbers back in:
ffmpeg -i rec/master.mp4 -c:v libx264 -crf 18 -preset slow -pix_fmt yuv420p -af "loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=..:measured_TP=..:measured_LRA=..:measured_thresh=..:offset=..:linear=true,aresample=48000" -c:a aac -b:a 192k -movflags +faststart showmark-demo.mp4
```

Re-recording changes the hashes, times and counts on screen, so update the captions and timings in `scripts/build-compositions.mjs` to match the new footage. Captions come from the spoken lines in `scripts/voice-lines.mjs`, timed across each clip; scenes stretch to fit their voice; the build refuses copy with dashes, exclamation marks or the banned hype words. Never check in or send a transaction on mainnet for the video: the mainnet shots are read-only page loads.
