#!/usr/bin/env bash
# Cuts the raw Playwright recordings in rec/ into the trimmed H.264 clips the composition uses.
set -euo pipefail
cd "$(dirname "$0")/.."
A=project/assets
mkdir -p $A/clips $A/stills
D=$(ls rec/checkin/desk/*.webm)
P=$(ls rec/checkin/phone/*.webm)
enc=(-c:v libx264 -crf 15 -preset slow -pix_fmt yuv420p -r 30 -an -movflags +faststart)
phone="crop=390:844:0:0,scale=780:1688:flags=lanczos"
ffmpeg -y -v error -ss 1.2 -t 13 -i rec/pages/landing.webm "${enc[@]}" $A/clips/landing.mp4
ffmpeg -y -v error -ss 5.5 -t 26 -i "$D" "${enc[@]}" $A/clips/desk.mp4
ffmpeg -y -v error -ss 0 -t 17.5 -i "$P" -vf "$phone" "${enc[@]}" $A/clips/phone-checkin.mp4
ffmpeg -y -v error -ss 16.5 -t 14 -i "$P" -vf "$phone" "${enc[@]}" $A/clips/phone-passport.mp4
ffmpeg -y -v error -ss 4.0 -t 12.4 -i rec/pages/sponsor.webm "${enc[@]}" $A/clips/sponsor.mp4
ffmpeg -y -v error -ss 3.0 -t 15 -i rec/pages/traction.webm "${enc[@]}" $A/clips/traction.mp4
ffmpeg -y -v error -ss 1.8 -t 12.2 -i rec/pages/integrations.webm -vf "tpad=stop_mode=clone:stop_duration=6" "${enc[@]}" $A/clips/integrations.mp4
cp rec/pages/checkintx.png $A/stills/explorer-checkin.png
cp rec/pages/settletx.png $A/stills/explorer-settle.png
cp rec/probe/deck1.png $A/stills/deck-problem.png
cp rec/probe/deck4.png $A/stills/deck-diagram.png
# The stamp thud: a pitched-down sine with a short noise click, synthesized here, no third-party audio.
mkdir -p $A/sfx
ffmpeg -y -v error -f lavfi -i "aevalsrc='0.9*sin(2*PI*(52+70*exp(-t*28))*t)*exp(-t*13)+0.35*(random(0)*2-1)*exp(-t*70)':s=48000:d=0.6" -af "lowpass=f=700,afade=t=out:st=0.45:d=0.15" $A/sfx/stamp.wav
# Mainnet scene: the verified ShowmarkRegistry (screenshot) and the last 8 s of the mainnet Judges' desk, padded with its last frame.
cp rec/pages/mainnet-registry.png $A/stills/mainnet-registry.png
L=$(ffprobe -v error -show_entries format=duration -of csv=p=0 rec/pages/mainnet-desk.webm)
ffmpeg -y -v error -ss "$(echo "$L - 8.5" | bc)" -t 8 -i rec/pages/mainnet-desk.webm -vf "tpad=stop_mode=clone:stop_duration=4" "${enc[@]}" $A/clips/mainnet-desk.mp4
