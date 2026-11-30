# Voiceover script

Spoken English for the demo video, one clip per line, voiced with Gemini TTS (`gemini-3.8-flash-tts`, voice Sulafat). The source of truth is `scripts/voice-lines.mjs`; `scripts/make-voice.mjs` turns it into trimmed clips normalized to -16 LUFS in `project/assets/voice/`.

Status: the script is written and the generator is ready, but the clips have not been generated yet, and `showmark-demo.mp4` is still silent with captions. Reading the API key from `.env.local` and calling the TTS API need the owner to allow it, or to run `node scripts/make-voice.mjs` themselves.

Direction sent before every line: "Say this warmly and naturally, like a founder talking to a friend over coffee, relaxed pace, standard American English:"

| Scene | Starts at (scene seconds) | Spoken line |
|---|---|---|
| title | 0.4 | Showmark. Sponsors pay only for the people who actually show up. |
| problem | 0.4 | Today, a sponsor funds an event and gets back a number on a slide. Nobody can check it. |
| pitch | 0.4 | So we built Showmark. The budget sits in escrow on QIE, and it only pays out when a real person checks in at the door. Whatever nobody earns goes back to the sponsor. |
| door | 0.4 | Here's a real door screen. We call it the Judges' desk. Its code changes every fifteen seconds. |
| door | 8.6 | Now a phone opens the door link. This is live, on QIE testnet. No app, no wallet, no gas. |
| door | 16.4 | Stamped, in seven point three seconds. The count on the door just went from one to two. And our relayer paid the network fee. |
| explorer | 0.4 | Here's that check-in on the public explorer. And in the very same block, the payout from the sponsor's escrow. Anyone can open both. |
| sponsor | 0.4 | The sponsor sees every verified person. This one paid point zero zero six QIE to the attendee, and point zero zero four to the organizer. |
| passport | 0.4 | Back on the phone, the stamp's already in their passport. It can't be sold or moved, and the reward waits there until they link QIE Wallet. |
| diagram | 0.4 | Under the hood, three signatures go in: the door's, the phone's, and a throwaway key from the code. One stamp and one payout come out. |
| traction | 0.4 | Our traction page reads everything from the chain. And to be clear, these are our own tests on testnet, not users. Real events start on mainnet. |
| integrations | 0.4 | We use QIE where the product needs it. QIE Wallet, QIE ID names, escrow in QIE or QUSDC, the price oracle, QIEDEX, and a Safe that owns the contracts. |
| security | 0.4 | Two hundred forty-two tests, full line and branch coverage, and four independent review rounds. Every exploit they found is now a test. |
| plan | 0.4 | Over the next ninety days, from December tenth, we take it to mainnet and to real events, and we count every milestone from the chain. |
| end | 0.6 | Try it yourself. Open showmark dot vercel dot app slash judges, and check in from your own phone. |
