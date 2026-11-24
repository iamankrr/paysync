#!/usr/bin/env bash
# Payment Requests API test. Demo accounts: demo / rahul.demo / priya.demo (password Demo@1234)
BASE="${BASE:-http://localhost:4000/api}"
PASS=0; FAIL=0
ok()  { PASS=$((PASS+1)); echo "  PASS  $1"; }
bad() { FAIL=$((FAIL+1)); echo "  FAIL  $1   ($2)"; }
check() { if [ "$2" = "$3" ]; then ok "$1"; else bad "$1" "expected $2, got $3"; fi; }

jget() { python3 -c '
import sys, json
try: d = json.load(sys.stdin)
except Exception: print(""); sys.exit()
for k in sys.argv[1].split("."):
    if isinstance(d, list):
        try: d = d[int(k)]
        except Exception: d = None
    elif isinstance(d, dict): d = d.get(k)
    else: d = None
    if d is None: break
print("" if d is None else d)' "$1"; }

req() { # method path token [json-body]
  local out
  if [ -n "$4" ]; then
    out=$(curl -s -w '\n%{http_code}' -X "$1" "$BASE$2" -H "Authorization: Bearer $3" -H 'Content-Type: application/json' -d "$4")
  else
    out=$(curl -s -w '\n%{http_code}' -X "$1" "$BASE$2" -H "Authorization: Bearer $3")
  fi
  CODE=$(printf '%s' "$out" | tail -n1); BODY=$(printf '%s' "$out" | sed '$d')
}

login() {
  curl -s -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
    -d "{\"email\":\"$1\",\"password\":\"Demo@1234\"}" | python3 -c '
import sys, json
def find(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k in ("token", "accessToken") and isinstance(v, str): return v
        for v in o.values():
            r = find(v)
            if r: return r
    return None
try: print(find(json.load(sys.stdin)) or "")
except Exception: print("")'
}

bal() { req GET /wallet "$1"; printf '%s' "$BODY" | jget data.wallet.balance; }
diff2() { python3 -c "print('%.2f' % (float('$1') - float('$2')))"; }

echo "== Login"
TA=$(login demo@paysync.app); TB=$(login rahul.demo@paysync.app); TC=$(login priya.demo@paysync.app)
for t in "$TA" "$TB" "$TC"; do [ -n "$t" ] || { echo "Login failed. Demo data seeded hai? (bash scripts/seed-demo.sh)"; exit 1; }; done
ok "3 demo users logged in"

# B ke paas kam se kam 300 ho, taaki payments test ho sakein
if python3 -c "import sys; sys.exit(0 if float('$(bal "$TB")') >= 300 else 1)"; then :; else req POST /wallet/topup "$TB" '{"amount":500}'; fi

echo "== Create"
req POST /payment-requests "$TA" '{"from":"rahul.demo@paysync.app","amount":10,"note":"Chai"}'
check "A requests Rs10 from B -> 201" 201 "$CODE"
check "status is PENDING" PENDING "$(printf '%s' "$BODY" | jget data.request.status)"
R1=$(printf '%s' "$BODY" | jget data.request.id)

req POST /payment-requests "$TA" '{"from":"demo@paysync.app","amount":10}'
check "request to self -> 400" 400 "$CODE"
req POST /payment-requests "$TA" '{"from":"nobody.here@paysync.app","amount":10}'
check "request to unknown user -> 404" 404 "$CODE"
req POST /payment-requests "$TA" '{"from":"rahul.demo@paysync.app","amount":0}'
case "$CODE" in 400|422) ok "amount 0 rejected ($CODE)";; *) bad "amount 0 rejected" "got $CODE";; esac
req POST /payment-requests "$TA" '{"from":"rahul.demo@paysync.app","amount":99999}'
case "$CODE" in 400|422) ok "amount above 50000 rejected ($CODE)";; *) bad "amount above 50000 rejected" "got $CODE";; esac
req POST /payment-requests "$TA" '{"from":"rahul.demo@paysync.app","amount":10.555}'
case "$CODE" in 400|422) ok "3 decimal places rejected ($CODE)";; *) bad "3 decimal places rejected" "got $CODE";; esac
CODE=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/payment-requests")
check "no token -> 401" 401 "$CODE"

echo "== List"
req GET "/payment-requests?box=incoming" "$TB"
check "B incoming list -> 200" 200 "$CODE"
printf '%s' "$BODY" | grep -q "$R1" && ok "B sees the request in incoming" || bad "B sees the request in incoming" "id not found"
[ "$(printf '%s' "$BODY" | jget data.pendingIncoming)" -ge 1 ] 2>/dev/null && ok "pendingIncoming count >= 1" || bad "pendingIncoming count" "$(printf '%s' "$BODY" | jget data.pendingIncoming)"
req GET "/payment-requests?box=outgoing" "$TA"
printf '%s' "$BODY" | grep -q "$R1" && ok "A sees the request in outgoing" || bad "A sees the request in outgoing" "id not found"
req GET "/payment-requests?box=incoming" "$TA"
printf '%s' "$BODY" | grep -q "$R1" && bad "A must NOT see it in incoming" "found" || ok "A does not see it in incoming"
req GET "/payment-requests?box=wrong" "$TA"
check "bad box value -> 400" 400 "$CODE"

echo "== Access control"
req POST "/payment-requests/$R1/pay" "$TA"
check "requester cannot pay own request -> 404" 404 "$CODE"
req POST "/payment-requests/$R1/pay" "$TC"
check "third person cannot pay -> 404" 404 "$CODE"
req POST "/payment-requests/$R1/decline" "$TA"
check "requester cannot decline -> 404" 404 "$CODE"
req POST "/payment-requests/not-a-uuid/pay" "$TB"
check "bad id -> 400" 400 "$CODE"

echo "== Pay"
A0=$(bal "$TA"); B0=$(bal "$TB")
req POST "/payment-requests/$R1/pay" "$TB"
check "B pays -> 201" 201 "$CODE"
check "status PAID" PAID "$(printf '%s' "$BODY" | jget data.request.status)"
check "replayed false" False "$(printf '%s' "$BODY" | jget data.replayed)"
A1=$(bal "$TA"); B1=$(bal "$TB")
check "payer balance down by 10.00" "-10.00" "$(diff2 "$B1" "$B0")"
check "requester balance up by 10.00" "10.00" "$(diff2 "$A1" "$A0")"
req POST "/payment-requests/$R1/pay" "$TB"
check "pay again -> 200 (replayed)" 200 "$CODE"
check "replayed true" True "$(printf '%s' "$BODY" | jget data.replayed)"
check "balances unchanged after replay" "$B1" "$(bal "$TB")"
req POST "/payment-requests/$R1/decline" "$TB"
check "decline a PAID request -> 409" 409 "$CODE"
req POST "/payment-requests/$R1/cancel" "$TA"
check "cancel a PAID request -> 409" 409 "$CODE"

echo "== Decline and Cancel"
req POST /payment-requests "$TA" '{"from":"rahul.demo@paysync.app","amount":10}'; R2=$(printf '%s' "$BODY" | jget data.request.id)
req POST "/payment-requests/$R2/decline" "$TB"
check "B declines -> 200" 200 "$CODE"
check "status DECLINED" DECLINED "$(printf '%s' "$BODY" | jget data.request.status)"
req POST "/payment-requests/$R2/pay" "$TB"
check "pay a DECLINED request -> 409" 409 "$CODE"
req POST /payment-requests "$TA" '{"from":"rahul.demo@paysync.app","amount":10}'; R3=$(printf '%s' "$BODY" | jget data.request.id)
req POST "/payment-requests/$R3/cancel" "$TB"
check "payer cannot cancel -> 404" 404 "$CODE"
req POST "/payment-requests/$R3/cancel" "$TA"
check "A cancels -> 200" 200 "$CODE"
check "status CANCELLED" CANCELLED "$(printf '%s' "$BODY" | jget data.request.status)"
req POST "/payment-requests/$R3/pay" "$TB"
check "pay a CANCELLED request -> 409" 409 "$CODE"

echo "== Insufficient balance"
C0=$(bal "$TC")
if python3 -c "import sys; sys.exit(0 if float('$C0') < 50000 else 1)"; then
  req POST /payment-requests "$TA" '{"from":"priya.demo@paysync.app","amount":50000}'; R4=$(printf '%s' "$BODY" | jget data.request.id)
  req POST "/payment-requests/$R4/pay" "$TC"
  check "pay above balance -> 422" 422 "$CODE"
  req GET "/payment-requests?box=incoming&status=PENDING" "$TC"
  printf '%s' "$BODY" | grep -q "$R4" && ok "failed pay leaves request PENDING" || bad "failed pay leaves request PENDING" "not pending"
  check "payer balance unchanged after failed pay" "$C0" "$(bal "$TC")"
  req POST "/payment-requests/$R4/cancel" "$TA"
else
  echo "  SKIP  priya has 50000+ balance"
fi

echo "== Parallel double-pay (5 requests at once)"
req POST /payment-requests "$TA" '{"from":"rahul.demo@paysync.app","amount":10,"note":"race"}'; R5=$(printf '%s' "$BODY" | jget data.request.id)
A2=$(bal "$TA"); B2=$(bal "$TB")
rm -f /tmp/pr_race_*
for i in 1 2 3 4 5; do
  ( curl -s -o /dev/null -w '%{http_code}\n' -X POST "$BASE/payment-requests/$R5/pay" -H "Authorization: Bearer $TB" > "/tmp/pr_race_$i" ) &
done
wait
CREATED=$(cat /tmp/pr_race_* | grep -c '^201$'); REPLAY=$(cat /tmp/pr_race_* | grep -c '^200$')
check "exactly one 201" 1 "$CREATED"
check "the other four are 200" 4 "$REPLAY"
check "payer charged exactly once (10.00)" "-10.00" "$(diff2 "$(bal "$TB")" "$B2")"
check "requester credited exactly once (10.00)" "10.00" "$(diff2 "$(bal "$TA")" "$A2")"
rm -f /tmp/pr_race_*

echo
TOTAL=$((PASS+FAIL))
echo "RESULT $PASS/$TOTAL"
[ "$FAIL" -eq 0 ]
