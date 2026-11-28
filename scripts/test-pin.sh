#!/usr/bin/env bash
# Usage: bash scripts/test-pin.sh   (server chalu hona chahiye)
API="${API:-http://localhost:4000/api}"
pass=0; fail=0
ok(){ if [ "$2" = "$3" ]; then pass=$((pass+1)); echo "PASS $1"; else fail=$((fail+1)); echo "FAIL $1 (got $2, want $3)"; fi; }
R=$RANDOM$RANDOM; PH="9$(printf '%09d' $((RANDOM*RANDOM%1000000000)))"; PH2="8$(printf '%09d' $((RANDOM*RANDOM%1000000000)))"
reg(){ curl -s -o /dev/null -X POST $API/auth/register -H 'Content-Type: application/json' -d "{\"name\":\"Pin Test\",\"email\":\"$1\",\"phone\":\"$2\",\"password\":\"Test@1234\"}"; }
login(){ curl -s -X POST $API/auth/login -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"Test@1234\"}" | sed -E 's/.*"token":"([^"]+)".*/\1/'; }
code(){ curl -s -o /dev/null -w '%{http_code}' "$@"; }
reg pin$R@t.dev $PH; reg pinb$R@t.dev $PH2
T=$(login pin$R@t.dev); H="Authorization: Bearer $T"; J='Content-Type: application/json'
ok "status 200" $(code $API/pin/status -H "$H") 200
ok "set pin bad format" $(code -X POST $API/pin/set -H "$H" -H "$J" -d '{"pin":"12","password":"Test@1234"}') 400
ok "set pin wrong password" $(code -X POST $API/pin/set -H "$H" -H "$J" -d '{"pin":"1234","password":"nope"}') 401
ok "set pin ok" $(code -X POST $API/pin/set -H "$H" -H "$J" -d '{"pin":"1234","password":"Test@1234"}') 200
ok "send without pin" $(code -X POST $API/wallet/send -H "$H" -H "$J" -d "{\"to\":\"pinb$R@t.dev\",\"amount\":10}") 403
ok "send wrong pin" $(code -X POST $API/wallet/send -H "$H" -H "$J" -H 'X-Payment-Pin: 9999' -d "{\"to\":\"pinb$R@t.dev\",\"amount\":10}") 403
ok "send right pin (no balance -> 422)" $(code -X POST $API/wallet/send -H "$H" -H "$J" -H 'X-Payment-Pin: 1234' -d "{\"to\":\"pinb$R@t.dev\",\"amount\":10}") 422
ok "limit too low" $(code -X PUT $API/pin/limit -H "$H" -H "$J" -d '{"limit":10,"password":"Test@1234"}') 400
ok "limit set 1000" $(code -X PUT $API/pin/limit -H "$H" -H "$J" -d '{"limit":1000,"password":"Test@1234"}') 200
MSG=$(curl -s -X POST $API/wallet/send -H "$H" -H "$J" -H 'X-Payment-Pin: 1234' -d "{\"to\":\"pinb$R@t.dev\",\"amount\":1500}")
echo "$MSG" | grep -q "Daily send limit" && ok "limit exceeded message" a a || ok "limit exceeded message" "$MSG" "Daily send limit..."
ok "card order over limit" $(code -X POST $API/payments/send-order -H "$H" -H "$J" -H 'X-Payment-Pin: 1234' -d "{\"to\":\"pinb$R@t.dev\",\"amount\":1500}") 422
for i in 1 2 3 4; do code -X POST $API/pin/verify -H "$H" -H "$J" -d '{"pin":"0000"}' >/dev/null; done
ok "5th wrong -> locked 429" $(code -X POST $API/pin/verify -H "$H" -H "$J" -d '{"pin":"0000"}') 429
ok "right pin while locked 429" $(code -X POST $API/pin/verify -H "$H" -H "$J" -d '{"pin":"1234"}') 429
ok "remove pin wrong password" $(code -X POST $API/pin/remove -H "$H" -H "$J" -d '{"password":"nope"}') 401
ok "remove pin ok" $(code -X POST $API/pin/remove -H "$H" -H "$J" -d '{"password":"Test@1234"}') 200
echo "== $pass passed, $fail failed"; [ $fail -eq 0 ]
