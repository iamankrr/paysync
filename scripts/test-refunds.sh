#!/usr/bin/env bash
# Usage: bash scripts/test-refunds.sh   (server chalu hona chahiye)
API="${API:-http://localhost:4000/api}"
pass=0; fail=0
ok(){ if [ "$2" = "$3" ]; then pass=$((pass+1)); echo "PASS $1"; else fail=$((fail+1)); echo "FAIL $1 (got $2, want $3)"; fi; }
R=$RANDOM$RANDOM
PA="9$(printf '%09d' $((RANDOM*RANDOM%1000000000)))"; PB="8$(printf '%09d' $((RANDOM*RANDOM%1000000000)))"
reg(){ curl -s -o /dev/null -X POST $API/auth/register -H 'Content-Type: application/json' -d "{\"name\":\"$3\",\"email\":\"$1\",\"phone\":\"$2\",\"password\":\"Test@1234\"}"; }
login(){ curl -s -X POST $API/auth/login -H 'Content-Type: application/json' -d "{\"email\":\"$1\",\"password\":\"Test@1234\"}" | sed -E 's/.*"token":"([^"]+)".*/\1/'; }
code(){ curl -s -o /dev/null -w '%{http_code}' "$@"; }
bal(){ curl -s $API/wallet -H "Authorization: Bearer $1" | sed -E 's/.*"balance":"?([0-9.]+)"?.*/\1/'; }
J='Content-Type: application/json'
reg ra$R@t.dev $PA Payer; reg rb$R@t.dev $PB Shop
TA=$(login ra$R@t.dev); TB=$(login rb$R@t.dev); HA="Authorization: Bearer $TA"; HB="Authorization: Bearer $TB"
curl -s -o /dev/null -X POST $API/wallet/topup -H "$HA" -H "$J" -H "Idempotency-Key: t$R" -d '{"amount":1000}'
S=$(curl -s -X POST $API/wallet/send -H "$HA" -H "$J" -H "Idempotency-Key: s$R" -d "{\"to\":\"rb$R@t.dev\",\"amount\":100}")
TX=$(echo "$S" | sed -E 's/.*"transaction":\{"id":"([^"]+)".*/\1/')
echo "payment txn: $TX"
ok "payer cannot refund (sender)" $(code -X POST $API/refunds -H "$HA" -H "$J" -d "{\"transactionId\":\"$TX\"}") 404
ok "bad id 400" $(code -X POST $API/refunds -H "$HB" -H "$J" -d '{"transactionId":"abc"}') 400
ok "unknown txn 404" $(code -X POST $API/refunds -H "$HB" -H "$J" -d '{"transactionId":"00000000-0000-4000-8000-000000000000"}') 404
ok "info remaining" $(curl -s $API/refunds/$TX -H "$HB" | grep -c '"remaining":"100"') 1
ok "partial refund 40" $(code -X POST $API/refunds -H "$HB" -H "$J" -H "Idempotency-Key: r1$R" -d "{\"transactionId\":\"$TX\",\"amount\":40,\"reason\":\"damaged\"}") 201
ok "replay same key 200" $(code -X POST $API/refunds -H "$HB" -H "$J" -H "Idempotency-Key: r1$R" -d "{\"transactionId\":\"$TX\",\"amount\":40,\"reason\":\"damaged\"}") 200
ok "payer balance 940" $(bal $TA) 940
ok "over-refund 70 -> 422" $(code -X POST $API/refunds -H "$HB" -H "$J" -d "{\"transactionId\":\"$TX\",\"amount\":70}") 422
ok "refund rest (60)" $(code -X POST $API/refunds -H "$HB" -H "$J" -d "{\"transactionId\":\"$TX\"}") 201
ok "payer balance back to 1000" $(bal $TA) 1000
ok "already fully refunded 422" $(code -X POST $API/refunds -H "$HB" -H "$J" -d "{\"transactionId\":\"$TX\"}") 422
ok "shop balance 0" $(bal $TB) 0
echo "== $pass passed, $fail failed"; [ $fail -eq 0 ]
