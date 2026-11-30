# Submit tonight

Ten steps for Adwait, Mon 30 Nov 2026. The official deadline is 23:59 CET, which is **04:29 IST on Tue 1 Dec**. Our own hard stop for pressing "Submit Project" is **03:30 IST**, so a slow page or a failed wallet step still leaves an hour.

The form can be edited after it is submitted, so never wait for something perfect. Submit with what is ready and edit later in the night.

Every text to paste is in `docs/SUBMISSION.md`.

| # | By (IST) | Step | Done when |
|---|---|---|---|
| 1 | 20:00 | **Register.** Go to https://hackathon.qie.digital/register, enter the team email, type the OTP, and set the team name. Skip if already registered; sign in instead. | You can open https://hackathon.qie.digital/submit while signed in |
| 2 | Done 30 Nov | **Safe created.** The protocol Safe is `0x0807AEdb08DC7c7A998CC7828E161859b7931FdE` on QIE Mainnet, one owner, threshold 1 (creation tx `0x99f715215bd197a2ecf5b49dfabdc8253ed55cbf0927bfaebe885fd5178b2fcf`). | Done |
| 3 | Done 30 Nov | **Keys funded.** The QIE team sent 4 QIE to the deployer (tx `0xc6a2346cdcf8cf1a238956e9358aee778ea8a1c308d2e08e69d0d3aabce270fc`) and 1 QIE to the relayer (tx `0x88269f8cf92813eff2bdfb6d093b10b0d7e6da399dd9e2c83f15dbdeb37a12db`). Contracts deployed 22:00 IST, block 12285534, and the Judges' desk is open as mainnet event 1. If the relayer runs low tonight, top it up from your QIE Wallet. | Done |
| 4 | 22:30 | **Accept ownership.** In safe.qie.digital open Apps, then Transaction Builder, load `docs/safe/accept-ownership-1990.json`, and sign once as the Safe's owner. One batch covers the registry, stamp, vault and bond. Until this is signed the Safe is only the pending owner, which is how the description lists it. | The lead confirms the Safe owns all four contracts |
| 5 | 22:30 | **Upload the video.** Upload the demo video to YouTube as public or unlisted, with the title "Showmark: sponsors pay only for people who actually show up". Open the link signed out to check it plays. | You have a YouTube URL |
| 6 | 23:00 | **Try the Judges' desk yourself.** Open https://showmark.vercel.app/judges on a laptop and scan it with your phone camera. | Your phone shows "You are checked in" with a stamp |
| 7 | 23:30 | **Steps 1 and 2 of the form.** Paste Team Name, Project Name ("Showmark"), choose the category labelled **Consumer Apps & Social**, paste the full description. Then Website `https://showmark.vercel.app`, GitHub `https://github.com/Adwaitbytes/showmark`, and the YouTube URL. | The "Next" button moves on from step 2 |
| 8 | 23:45 | **Step 3, social.** Fill the X, Discord and Telegram handles you want shown, or leave them empty. | Step 4 opens |
| 9 | 00:00 | **Step 4, wallet.** Disable every wallet extension except QIE Wallet. Click "Connect QIE Wallet" (or type your own QIE Wallet address), then "Verify Wallet" until it shows "Verified". Never use the deployer or relayer address. | "Verified" is shown |
| 10 | 03:30 at the latest | **Review and submit.** Read the review screen once, press "Submit Project", screenshot the success screen, then open the dashboard and check the category reads "Consumer Apps & Social". Send both screenshots to the lead. | Screenshots are saved in `docs/EVIDENCE.md` |

## If something slips

- **Ownership is not accepted by 03:00 IST.** Submit anyway, then sign the batch as soon as you can; the description already lists the Safe as pending owner, so nothing in it is untrue either way.
- **The video is not ready.** The form requires a video link. Upload whatever cut exists, even a plain screen recording of the Judges' desk check-in with voiceover, then upload the better cut as a new video and edit the Product Video URL in the form before 04:29 IST.
- **The wallet step fails.** Type the address by hand into the field, then press "Verify Wallet".
- **The category shows wrong after submitting.** Edit it once. If it still shows wrong, email info@qie.digital with the project name before 04:29 IST.
- **The form will not load.** Try another browser, then email info@qie.digital before the deadline with the repo, app and video links, so there is a timestamped record.

## Never

- Paste a seed phrase or private key anywhere.
- Claim users, sponsors or numbers that are not on the chain. The description already says we have no real users yet.
