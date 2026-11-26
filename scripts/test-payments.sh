#!/usr/bin/env bash
# Razorpay (TEST mode) order + verification test. Demo users: demo (A) / rahul.demo (B), password Demo@1234
# Order creation really calls Razorpay's test API. Signatures here are computed with the key secret from server/.env,
# which proves OUR verification logic. The real popup payment is tested in the browser in the next step.
BASE="${BASE:-http://localhost:4000/api}"
HERE="$(cd "$(dirname "$0")" && pwd)"
set -a; . "$HERE/../server/.env"; set +a
PASS=0; FAIL=0
ok()  { PASS=$((PASS+1)); echo "  PASS  $1"; }
bad() { FAIL=$((FAIL+1)); echo "  FAIL  $1   ($2)"; }
check() { if [ "$2" = "$3" ]; then ok "$1"; else bad "$1" "expected $2, got $3"; fi; }
check_any() { case " $2 " in *" $3 "*) ok "$1";; *) bad "$1" "expected one of [$2], got $3";; esac; }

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
print("" if d is None else str(d).lower() if isinstance(d, bool) else d)' "$1"; }

req() { # method path token [json-body]
  local args=(-s -w '\n%{http_code}' -X "$1" "$BASE$2")
  [ -n "$3" ] && args+=(-H "Authorization: Bearer $3")
  [ -n "$4" ] && args+=(-H 'Content-Type: application/json' -d "$4")
  local out; out=$(curl "${args[@]}")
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
balance() { req GET /wallet "$1"; printf '%s' "$BODY" | jget data.wallet.balance; }
num() { python3 -c "print(round($1,2))"; }
sign() { printf '%s|%s' "$1" "$2" | openssl dgst -sha256 -hmac "$RAZORPAY_KEY_SECRET" | awk '{print $NF}'; }

[ -n "$RAZORPAY_KEY_SECRET" ] || { echo "RAZORPAY_KEY_SECRET server/.env me nahi mila"; exit 1; }

echo "== Login"
TA=$(login demo@paysync.app); TB=$(login rahul.demo@paysync.app)
for t in "$TA" "$TB"; do [ -n "$t" ] || { echo "Login failed. Demo data seeded hai?"; exit 1; }; done
ok "2 demo users logged in"

echo "== Auth + validation"
req POST /payments/order "" '{"amount":10}'; check "order without token -> 401" 401 "$CODE"
req POST /payments/verify "" '{"razorpayOrderId":"order_x","razorpayPaymentId":"pay_x","razorpaySignature":"x"}'
check "verify without token -> 401" 401 "$CODE"
req POST /payments/order "$TA" '{"amount":0}'; check_any "amount 0 rejected" "400 422" "$CODE"
req POST /payments/order "$TA" '{"amount":50001}'; check_any "amount 50001 rejected" "400 422" "$CODE"
req POST /payments/order "$TA" '{"amount":"abc"}'; check_any "non-number rejected" "400 422" "$CODE"

echo "== Create a real Razorpay test order"
B0=$(balance "$TA")
req POST /payments/order "$TA" '{"amount":7}'
check "order created -> 201" 201 "$CODE"
OID=$(printf '%s' "$BODY" | jget data.orderId)
case "$OID" in order_*) ok "got Razorpay order id ($OID)";; *) bad "order id" "got '$OID' body=$BODY";; esac
check "amount sent to checkout is in paise (700)" 700 "$(printf '%s' "$BODY" | jget data.amount)"
case "$(printf '%s' "$BODY" | jget data.keyId)" in rzp_test_*) ok "checkout gets a TEST key id";; *) bad "key id" "$BODY";; esac
case "$BODY" in *KEY_SECRET*|*"$RAZORPAY_KEY_SECRET"*) bad "secret leaked in response" "!!";; *) ok "key secret not in response";; esac
check "balance unchanged after order only" "$B0" "$(balance "$TA")"

echo "== Verification security"
PID="pay_TEST$RANDOM$RANDOM"
req POST /payments/verify "$TA" "{\"razorpayOrderId\":\"$OID\",\"razorpayPaymentId\":\"$PID\",\"razorpaySignature\":\"deadbeef\"}"
check "wrong signature -> 400" 400 "$CODE"
check "balance unchanged after bad signature" "$B0" "$(balance "$TA")"
SIG=$(sign "$OID" "$PID")
req POST /payments/verify "$TB" "{\"razorpayOrderId\":\"$OID\",\"razorpayPaymentId\":\"$PID\",\"razorpaySignature\":\"$SIG\"}"
check "other user cannot verify my order -> 404" 404 "$CODE"
req POST /payments/verify "$TA" "{\"razorpayOrderId\":\"order_doesnotexist\",\"razorpayPaymentId\":\"$PID\",\"razorpaySignature\":\"$SIG\"}"
check "unknown order -> 404" 404 "$CODE"
check "balance still unchanged" "$B0" "$(balance "$TA")"

echo "== Valid signature credits exactly once"
req POST /payments/verify "$TA" "{\"razorpayOrderId\":\"$OID\",\"razorpayPaymentId\":\"$PID\",\"razorpaySignature\":\"$SIG\"}"
check "valid signature -> 200" 200 "$CODE"
check "status PAID" PAID "$(printf '%s' "$BODY" | jget data.status)"
check "replayed false on first" false "$(printf '%s' "$BODY" | jget data.replayed)"
B1=$(balance "$TA"); check "balance +7" "$(num "$B0+7")" "$B1"
req POST /payments/verify "$TA" "{\"razorpayOrderId\":\"$OID\",\"razorpayPaymentId\":\"$PID\",\"razorpaySignature\":\"$SIG\"}"
check "same verify again -> 200" 200 "$CODE"
check "replayed true" true "$(printf '%s' "$BODY" | jget data.replayed)"
check "balance not credited twice" "$B1" "$(balance "$TA")"
PID2="pay_TEST$RANDOM$RANDOM"; SIG2=$(sign "$OID" "$PID2")
req POST /payments/verify "$TA" "{\"razorpayOrderId\":\"$OID\",\"razorpayPaymentId\":\"$PID2\",\"razorpaySignature\":\"$SIG2\"}"
check_any "second payment id on a paid order does not credit" "200 409" "$CODE"
check "balance still not credited twice" "$B1" "$(balance "$TA")"

echo "== Parallel verify on a fresh order credits once"
req POST /payments/order "$TA" '{"amount":3}'; OID2=$(printf '%s' "$BODY" | jget data.orderId)
PID3="pay_TEST$RANDOM$RANDOM"; SIG3=$(sign "$OID2" "$PID3")
B2=$(balance "$TA")
for i in 1 2 3 4; do
  curl -s -o /dev/null -X POST "$BASE/payments/verify" -H "Authorization: Bearer $TA" -H 'Content-Type: application/json' \
    -d "{\"razorpayOrderId\":\"$OID2\",\"razorpayPaymentId\":\"$PID3\",\"razorpaySignature\":\"$SIG3\"}" &
done
wait
check "4 parallel verifies -> credited once (+3)" "$(num "$B2+3")" "$(balance "$TA")"

echo
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
