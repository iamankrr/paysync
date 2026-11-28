#!/usr/bin/env bash
# Usage: bash scripts/test-notif-prefs.sh   (server chalu hona chahiye)
API="${API:-http://localhost:4000/api}"
pass=0; fail=0
ok(){ if [ "$2" = "$3" ]; then pass=$((pass+1)); echo "PASS $1"; else fail=$((fail+1)); echo "FAIL $1 (got $2, want $3)"; fi; }
R=$RANDOM$RANDOM; PA="9$(printf '%09d' $((RANDOM*RANDOM%1000000000)))"; PB="8$(printf '%09d' $((RANDOM*RANDOM%1000000000)))"
reg(){ curl -s -o /dev/null -X POST $API/auth/register -H 'Content-Type: application/json' -d "{\"name\":\"$3\",\"email\":\"$1\",\"phone\":\"$2\",\"password\":\"Test@1234\"}"; }
login(){ curl -s -X POST $API/auth/login -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"Test@1234\"}" | sed -E 's/.*"token":"([^"]+)".*/\1/'; }
code(){ curl -s -o /dev/null -w '%{http_code}' "$@"; }
J='Content-Type: application/json'
reg pa$R@t.dev $PA Receiver; reg pb$R@t.dev $PB Sender
TA=$(login pa$R@t.dev); TB=$(login pb$R@t.dev); HA="Authorization: Bearer $TA"; HB="Authorization: Bearer $TB"
curl -s -o /dev/null -X POST $API/wallet/topup -H "$HB" -H "$J" -H "Idempotency-Key: t$R" -d '{"amount":500}'
ok "defaults on" $(curl -s $API/notification-prefs -H "$HA" | grep -c '"moneyReceived":true,"requests":true') 1
ok "bad body 400" $(code -X PUT $API/notification-prefs -H "$HA" -H "$J" -d '{"moneyReceived":"x"}') 400
ok "turn money off" $(code -X PUT $API/notification-prefs -H "$HA" -H "$J" -d '{"moneyReceived":false,"requests":true}') 200
curl -s -o /dev/null -X POST $API/wallet/send -H "$HB" -H "$J" -H "Idempotency-Key: s1$R" -d "{\"to\":\"pa$R@t.dev\",\"amount\":10}"
sleep 1
ok "no notification while off" $(curl -s $API/notifications -H "$HA" | grep -c '"MONEY_RECEIVED"') 0
curl -s -o /dev/null -X PUT $API/notification-prefs -H "$HA" -H "$J" -d '{"moneyReceived":true,"requests":true}'
curl -s -o /dev/null -X POST $API/wallet/send -H "$HB" -H "$J" -H "Idempotency-Key: s2$R" -d "{\"to\":\"pa$R@t.dev\",\"amount\":10}"
sleep 1
ok "notification when on" $(curl -s $API/notifications -H "$HA" | grep -c '"MONEY_RECEIVED"') 1
curl -s -o /dev/null -X POST $API/pin/set -H "$HA" -H "$J" -d '{"pin":"1234","password":"Test@1234"}'
sleep 1
ok "security alert on PIN set" $(curl -s $API/notifications -H "$HA" | grep -c '"SECURITY_ALERT"') 1
ok "prefs need auth" $(code $API/notification-prefs) 401
echo "== $pass passed, $fail failed"; [ $fail -eq 0 ]
