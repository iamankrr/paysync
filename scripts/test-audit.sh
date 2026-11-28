#!/usr/bin/env bash
# Usage: bash scripts/test-audit.sh   (server chalu hona chahiye)
API="${API:-http://localhost:4000/api}"
pass=0; fail=0
ok(){ if [ "$2" = "$3" ]; then pass=$((pass+1)); echo "PASS $1"; else fail=$((fail+1)); echo "FAIL $1 (got $2, want $3)"; fi; }
R=$RANDOM$RANDOM; PH="9$(printf '%09d' $((RANDOM*RANDOM%1000000000)))"; PH2="8$(printf '%09d' $((RANDOM*RANDOM%1000000000)))"
reg(){ curl -s -o /dev/null -X POST $API/auth/register -H 'Content-Type: application/json' -d "{\"name\":\"Audit\",\"email\":\"$1\",\"phone\":\"$2\",\"password\":\"Test@1234\"}"; }
login(){ curl -s -X POST $API/auth/login -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"${2:-Test@1234}\"}"; }
code(){ curl -s -o /dev/null -w '%{http_code}' "$@"; }
reg au$R@t.dev $PH; reg aub$R@t.dev $PH2
login au$R@t.dev WrongPass1 >/dev/null
T=$(login au$R@t.dev | sed -E 's/.*"token":"([^"]+)".*/\1/'); H="Authorization: Bearer $T"; J='Content-Type: application/json'
curl -s -o /dev/null -X POST $API/pin/set -H "$H" -H "$J" -d '{"pin":"1234","password":"Test@1234"}'
curl -s -o /dev/null -X POST $API/wallet/send -H "$H" -H "$J" -H 'X-Payment-Pin: 9999' -d "{\"to\":\"aub$R@t.dev\",\"amount\":10}"
sleep 1
L=$(curl -s $API/audit/mine -H "$H")
for a in LOGIN LOGIN_FAILED PIN_SET PIN_FAILED; do
  ok "audit has $a" $(echo "$L" | grep -c "\"action\":\"$a\"") 1
done
ok "no PIN/password in log" $(echo "$L" | grep -cE '1234|9999|Test@1234|WrongPass1') 0
ok "mine needs auth" $(code $API/audit/mine) 401
ok "admin log forbidden for user" $(code $API/audit -H "$H") 403
echo "== $pass passed, $fail failed"; [ $fail -eq 0 ]
