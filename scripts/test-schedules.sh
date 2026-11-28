#!/usr/bin/env bash
# Usage: bash scripts/test-schedules.sh   (server chalu; psql chahiye; server/.env me CRON_SECRET)
API="${API:-http://localhost:4000/api}"
ENVF=~/Desktop/paysync/server/.env
DBURL=$(grep -E '^DATABASE_URL=' $ENVF | head -1 | cut -d= -f2- | tr -d '"'); DBURL=${DBURL%%\?*}
CRON=$(grep -E '^CRON_SECRET=' $ENVF | head -1 | cut -d= -f2- | tr -d '"')
pass=0; fail=0
ok(){ if [ "$2" = "$3" ]; then pass=$((pass+1)); echo "PASS $1"; else fail=$((fail+1)); echo "FAIL $1 (got $2, want $3)"; fi; }
R=$RANDOM$RANDOM; PA="9$(printf '%09d' $((RANDOM*RANDOM%1000000000)))"; PB="8$(printf '%09d' $((RANDOM*RANDOM%1000000000)))"
reg(){ curl -s -o /dev/null -X POST $API/auth/register -H 'Content-Type: application/json' -d "{\"name\":\"$3\",\"email\":\"$1\",\"phone\":\"$2\",\"password\":\"Test@1234\"}"; }
login(){ curl -s -X POST $API/auth/login -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"Test@1234\"}" | sed -E 's/.*"token":"([^"]+)".*/\1/'; }
code(){ curl -s -o /dev/null -w '%{http_code}' "$@"; }
bal(){ curl -s $API/wallet -H "Authorization: Bearer $1" | sed -E 's/.*"balance":"?([0-9.]+)"?.*/\1/'; }
sql(){ psql "$DBURL" -tA -c "$1"; }
iso(){ node -e "console.log(new Date(Date.now()+($1)*60000).toISOString())"; }
J='Content-Type: application/json'
reg sa$R@t.dev $PA Payer; reg sb$R@t.dev $PB Friend
TA=$(login sa$R@t.dev); TB=$(login sb$R@t.dev); HA="Authorization: Bearer $TA"
curl -s -o /dev/null -X POST $API/wallet/topup -H "$HA" -H "$J" -H "Idempotency-Key: t$R" -d '{"amount":500}'
ok "start in past -> 400" $(code -X POST $API/scheduled-payments -H "$HA" -H "$J" -d "{\"to\":\"sb$R@t.dev\",\"amount\":25,\"frequency\":\"WEEKLY\",\"startAt\":\"$(iso -10)\"}") 400
ok "to self -> 400" $(code -X POST $API/scheduled-payments -H "$HA" -H "$J" -d "{\"to\":\"sa$R@t.dev\",\"amount\":25,\"frequency\":\"WEEKLY\",\"startAt\":\"$(iso 5)\"}") 400
C=$(curl -s -X POST $API/scheduled-payments -H "$HA" -H "$J" -d "{\"to\":\"sb$R@t.dev\",\"amount\":25,\"note\":\"rent\",\"frequency\":\"WEEKLY\",\"startAt\":\"$(iso 5)\"}")
ID=$(echo "$C" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
ok "create weekly" $(echo "$C" | grep -c '"frequency":"WEEKLY"') 1
ok "listed" $(curl -s $API/scheduled-payments -H "$HA" | grep -c "$ID") 1
ok "bad cron secret -> 401" $(code -X POST $API/internal/run-schedules -H "x-cron-secret: wrongwrongwrongwrong") 401
ok "not due yet: nothing paid" $(curl -s -X POST $API/internal/run-schedules -H "x-cron-secret: $CRON" | grep -c '"processed":0') 1
sql "update scheduled_payments set next_run_at = (now() at time zone 'utc') - interval '1 minute' where id='$ID'" >/dev/null
curl -s -o /dev/null -X POST $API/internal/run-schedules -H "x-cron-secret: $CRON"
ok "friend got 25" $(bal $TB) 25
ok "runCount 1" $(sql "select run_count from scheduled_payments where id='$ID'") 1
ok "next run in future" $(sql "select next_run_at > (now() at time zone 'utc') from scheduled_payments where id='$ID'") t
curl -s -o /dev/null -X POST $API/internal/run-schedules -H "x-cron-secret: $CRON"
ok "no double payment" $(bal $TB) 25
C2=$(curl -s -X POST $API/scheduled-payments -H "$HA" -H "$J" -d "{\"to\":\"sb$R@t.dev\",\"amount\":5000,\"frequency\":\"ONCE\",\"startAt\":\"$(iso 5)\"}")
ID2=$(echo "$C2" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
sql "update scheduled_payments set next_run_at = (now() at time zone 'utc') - interval '1 minute' where id='$ID2'" >/dev/null
curl -s -o /dev/null -X POST $API/internal/run-schedules -H "x-cron-secret: $CRON"
ok "failed once-payment is paused" $(sql "select status from scheduled_payments where id='$ID2'") PAUSED
ok "pause active" $(code -X POST $API/scheduled-payments/$ID/pause -H "$HA") 200
ok "cancel" $(code -X DELETE $API/scheduled-payments/$ID -H "$HA") 200
ok "status cancelled" $(sql "select status from scheduled_payments where id='$ID'") CANCELLED
echo "== $pass passed, $fail failed"; [ $fail -eq 0 ]
