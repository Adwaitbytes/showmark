# Voiceover script

Spoken English for the demo video, one clip per line, voiced with Gemini TTS (`gemini-3.8-flash-tts`, voice Sulafat). The source of truth is `scripts/voice-lines.mjs`; `scripts/make-voice.mjs` turns it into trimmed clips normalized to -16 LUFS in `project/assets/voice/`.

Status: in the video. The lead generated the clips on 30 Nov; captions are the `cap` text of each line in `scripts/voice-lines.mjs`.

No style direction is sent: the model read a prefix aloud, so each line is sent as plain text.

| Scene | Starts at (scene seconds) | Spoken line |
|---|---|---|
| title | 0.3 | Showmark. Sponsors pay only for the people who actually show up. |
| problem | 0.3 | Today, a sponsor funds an event and gets back a number on a slide. Nobody can check it. |
| pitch | 0.3 | So we built Showmark. The budget sits in escrow on QIE, and it only pays out when a real person checks in at the door. Whatever nobody earns goes back to the sponsor. |
| door | 0.3 | Here's a real door screen. We call it the Judges' desk. Its code changes every fifteen seconds. |
| door | 8.4 | Now a phone opens the door link. This is live, on QIE testnet. No app, no wallet, no gas. |
| door | 16.05 | Stamped, in seven point three seconds. The count on the door just went from one to two. And our relayer paid the network fee. |
| explorer | 0.3 | Here's that check-in on the public explorer. And in the very same block, the payout from the sponsor's escrow. Anyone can open both. |
| sponsor | 0.3 | The sponsor sees every verified person. This one paid point zero zero six QIE to the attendee, and point zero zero four to the organizer. |
| passport | 0.3 | Back on the phone, the stamp's already in their passport. It can't be sold or moved, and the reward waits there until they link QIE Wallet. |
| diagram | 0.3 | Under the hood, three signatures go in: the door's, the phone's, and a throwaway key from the code. One stamp and one payout come out. |
| traction | 0.3 | Our traction page reads everything from the chain. What you see here is our own testing on testnet, before launch. Not users. |
| integrations | 0.3 | We use QIE where the product needs it. QIE Wallet, QIE ID names, escrow in QIE or QUSDC, the price oracle, QIEDEX, and a Safe that owns the contracts. |
| security | 0.3 | Two hundred forty-two tests, full line and branch coverage, and four independent review rounds. Every exploit they found is now a test. |
| plan | 0.3 | Showmark is now live on QIE Mainnet. Over the next ninety days, from December tenth, we take it to real events, and we count every milestone from the chain. |
| mainnet | 0.3 | And this is the launch. All six contracts are live on QIE Mainnet, verified on the explorer, with ownership passing to our Safe. The Judges' desk is open on mainnet right now. |
| end | 0.5 | Try it yourself. Open showmark dot vercel dot app slash judges, and check in from your own phone. |
