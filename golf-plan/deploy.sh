#!/bin/bash
# 100切りまでの改善プログラム（図解・動画・タイマー）を surge に出し直す
set -e
D=~/golf-plan
mkdir -p "$D"
for f in index.html timer.html; do curl -sL "https://bp-tracker-xi.vercel.app/golf-plan/$f?z=$(date +%s)" -o "$D/$f"; done
npx surge "$D" miyotore-golf-plan.surge.sh
