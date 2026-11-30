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
ffmpeg -y -v error -ss 3.2 -t 15 -i rec/pages/traction.webm "${enc[@]}" $A/clips/traction.mp4
ffmpeg -y -v error -ss 1.8 -t 12.2 -i rec/pages/integrations.webm "${enc[@]}" $A/clips/integrations.mp4
cp rec/pages/checkintx.png $A/stills/explorer-checkin.png
cp rec/pages/settletx.png $A/stills/explorer-settle.png
cp rec/probe/deck1.png $A/stills/deck-problem.png
cp rec/probe/deck4.png $A/stills/deck-diagram.png
