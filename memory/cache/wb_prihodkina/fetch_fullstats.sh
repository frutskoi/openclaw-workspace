#!/usr/bin/env bash
set -u
TOK=$(node -e 'const k=require("/home/clawd/.openclaw/workspace/memory/cache/mp_keys.json");process.stdout.write(k.wb_prihodkina.token)')
OUT=/home/clawd/.openclaw/workspace/memory/cache/wb_prihodkina
IDS=($(node -e 'const i=require("/home/clawd/.openclaw/workspace/memory/cache/wb_prihodkina/_ids.json");process.stdout.write(i.join(" "))'))
CH=10
for ((s=0; s<${#IDS[@]}; s+=CH)); do
  PART=$(IFS=,; echo "${IDS[@]:s:CH}")
  URL="https://advert-api.wildberries.ru/adv/v3/fullstats?dateFrom=2026-11-30&dateTo=2026-12-09&ids=$PART"
  IDX=$((s/CH))
  for try in 1 2 3 4 5 6 7 8; do
    BODY=$(curl -sS -m 60 -H "Authorization: $TOK" "$URL")
    if [ -z "$BODY" ]; then sleep 5; continue; fi
    if echo "$BODY" | grep -q '"status":429'; then sleep 6; continue; fi
    if echo "$BODY" | grep -q 'bad request'; then echo "BADREQ_$IDX: $BODY" > "$OUT/fullstats_part_$IDX.json"; break; fi
    echo "$BODY" > "$OUT/fullstats_part_$IDX.json"
    break
  done
  [ -s "$OUT/fullstats_part_$IDX.json" ] || echo "FAILED_PART_$IDX" > "$OUT/fullstats_part_$IDX.json"
  sleep 1
done
echo DONE
