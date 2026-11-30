# Submit tonight

Ten steps for Yathu, Mon 30 Nov 2026. The official deadline is 23:59 CET, which is **04:29 IST on Tue 1 Dec**. Our own hard stop for pressing "Submit Project" is **03:30 IST**, so a slow page or a failed wallet step still leaves an hour.

The form can be edited after it is submitted, so never wait for something perfect. Submit with what is ready and edit later in the night.

Every text to paste is in `docs/SUBMISSION.md`.

| # | By (IST) | Step | Done when |
|---|---|---|---|
| 1 | 20:00 | **Register.** Go to https://hackathon.qie.digital/register, enter the team email, type the OTP, and set the team name. Skip if already registered; sign in instead. | You can open https://hackathon.qie.digital/submit while signed in |
| 2 | 20:30 | **Create the Safe.** On https://safe.qie.digital, network QIE Mainnet, two or three team members as owners, threshold 2. Paste the Safe address in chat (it is public). | The lead confirms the Safe has code on chain 1990 |
| 3 | 20:30 | **Fund the two keys.** From your QIE Wallet on mainnet, send at least 10 QIE to the deployer `0xA8C849C243BA940102d2deB99971e4c713411926` and at least 5 QIE to the relayer `0xAaca310b66413Ebbf240b59dFE75Fb873d903660`. Copy both addresses from this file, never retype them. | Both transfers show on https://mainnet.qie.digital |
| 4 | 22:00 | **Accept ownership.** The lead runs `scripts/mainnet-launch.sh` and sends you `docs/safe/accept-ownership-1990.json`. In safe.qie.digital open Apps, then Transaction Builder, load the file, and have two owners sign. One batch covers the registry, stamp, vault and bond. | The lead confirms the Safe owns all four contracts and the Judges' desk is open on mainnet |
| 5 | 22:30 | **Upload the video.** Upload the demo video to YouTube as public or unlisted, with the title "Showmark: sponsors pay only for people who actually show up". Open the link signed out to check it plays. | You have a YouTube URL |
| 6 | 23:00 | **Try the Judges' desk yourself.** Open https://showmark.vercel.app/judges on a laptop and scan it with your phone camera. | Your phone shows "You are checked in" with a stamp |
| 7 | 23:30 | **Steps 1 and 2 of the form.** Paste Team Name, Project Name ("Showmark"), choose the category labelled **Consumer Apps & Social**, paste the full description. Then Website `https://showmark.vercel.app`, GitHub `https://github.com/Adwaitbytes/showmark`, and the YouTube URL. | The "Next" button moves on from step 2 |
| 8 | 23:45 | **Step 3, social.** Fill the X, Discord and Telegram handles you want shown, or leave them empty. | Step 4 opens |
| 9 | 00:00 | **Step 4, wallet.** Disable every wallet extension except QIE Wallet. Click "Connect QIE Wallet" (or type your own QIE Wallet address), then "Verify Wallet" until it shows "Verified". Never use the deployer or relayer address. | "Verified" is shown |
| 10 | 03:30 at the latest | **Review and submit.** Read the review screen once, press "Submit Project", screenshot the success screen, then open the dashboard and check the category reads "Consumer Apps & Social". Send both screenshots to the lead. | Screenshots are saved in `docs/EVIDENCE.md` |

## If something slips

- **Mainnet is not live by 02:30 IST.** Submit anyway at step 10 with the testnet addresses, which are clearly labelled testnet in the description, and tell the lead. When mainnet lands before 04:29, edit the submission from the profile page and paste the mainnet addresses. Testnet-only projects are not eligible, so the edit matters.
- **The video is not ready.** The form requires a video link. Upload whatever cut exists, even a plain screen recording of the Judges' desk check-in with voiceover, then upload the better cut as a new video and edit the Product Video URL in the form before 04:29 IST.
- **The wallet step fails.** Type the address by hand into the field, then press "Verify Wallet".
- **The category shows wrong after submitting.** Edit it once. If it still shows wrong, email info@qie.digital with the project name before 04:29 IST.
- **The form will not load.** Try another browser, then email info@qie.digital before the deadline with the repo, app and video links, so there is a timestamped record.

## Never

- Paste a seed phrase or private key anywhere.
- Claim users, sponsors or numbers that are not on the chain. The description already says we have no real users yet.
