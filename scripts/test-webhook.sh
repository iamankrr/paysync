#!/usr/bin/env bash
# Razorpay webhook test (signatures are made locally with RAZORPAY_WEBHOOK_SECRET from server/.env).
BASE="${BASE:-http://localhost:4000/api}"
HERE="$(cd "$(dirname "$0")" && pwd)"
set -a; . "$HERE/../server/.env"; set +a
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
wsign() { printf '%s' "$1" | openssl dgst -sha256 -hmac "$RAZORPAY_WEBHOOK_SECRET" | awk '{print $NF}'; }
# hook <event> <order_id> <payment_id> <amount_paise> [signature override]  -> sets HCODE
hook() {
  local payload sig
  payload=$(printf '{"event":"%s","payload":{"payment":{"entity":{"id":"%s","order_id":"%s","amount":%s,"currency":"INR","status":"captured"}}}}' "$1" "$3" "$2" "$4")
  sig="${5:-$(wsign "$payload")}"
  HCODE=$(curl -s -o /tmp/ps_hook_body -w '%{http_code}' -X POST "$BASE/payments/webhook" \
    -H 'Content-Type: application/json' -H "X-Razorpay-Signature: $sig" --data-binary "$payload")
}
neworder() { req POST /payments/order "$TA" "{\"amount\":$1}"; printf '%s' "$BODY" | jget data.orderId; }

[ -n "$RAZORPAY_WEBHOOK_SECRET" ] || { echo "RAZORPAY_WEBHOOK_SECRET server/.env me nahi mila"; exit 1; }
echo "== Login"
TA=$(login demo@paysync.app); [ -n "$TA" ] || { echo "Login failed"; exit 1; }
ok "demo user logged in"

echo "== Signature checks"
O1=$(neworder 4); B0=$(balance "$TA")
case "$O1" in order_*) ok "test order created ($O1)";; *) bad "order create" "$BODY";; esac
hook payment.captured "$O1" pay_WH1$RANDOM 400 "deadbeef"; check "bad signature -> 400" 400 "$HCODE"
HCODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/payments/webhook" -H 'Content-Type: application/json' --data-binary '{"event":"payment.captured"}')
check "missing signature -> 400" 400 "$HCODE"
check "balance unchanged after rejected hooks" "$B0" "$(balance "$TA")"

echo "== Webhook credits the wallet (browser never called /verify)"
P1=pay_WH1$RANDOM
hook payment.captured "$O1" "$P1" 400; check "valid payment.captured -> 200" 200 "$HCODE"
B1=$(balance "$TA"); check "balance +4" "$(num "$B0+4")" "$B1"
hook payment.captured "$O1" "$P1" 400; check "same webhook again -> 200" 200 "$HCODE"
check "not credited twice" "$B1" "$(balance "$TA")"
hook order.paid "$O1" "$P1" 400; check "order.paid for same order -> 200" 200 "$HCODE"
check "still not credited twice" "$B1" "$(balance "$TA")"

echo "== Webhook after browser verify does not double credit"
O2=$(neworder 6); P2=pay_WH2$RANDOM; B2=$(balance "$TA")
SIG=$(printf '%s|%s' "$O2" "$P2" | openssl dgst -sha256 -hmac "$RAZORPAY_KEY_SECRET" | awk '{print $NF}')
req POST /payments/verify "$TA" "{\"razorpayOrderId\":\"$O2\",\"razorpayPaymentId\":\"$P2\",\"razorpaySignature\":\"$SIG\"}"
check "verify -> 200" 200 "$CODE"; B3=$(balance "$TA"); check "balance +6" "$(num "$B2+6")" "$B3"
hook payment.captured "$O2" "$P2" 600; check "webhook after verify -> 200" 200 "$HCODE"
check "balance unchanged by late webhook" "$B3" "$(balance "$TA")"

echo "== Things that must NOT credit"
O3=$(neworder 9); B4=$(balance "$TA")
hook payment.captured "$O3" pay_WH3$RANDOM 100; check "wrong amount -> 200 (ignored)" 200 "$HCODE"
check "wrong amount did not credit" "$B4" "$(balance "$TA")"
hook payment.failed "$O3" pay_WH4$RANDOM 900; check "payment.failed event -> 200 (ignored)" 200 "$HCODE"
check "failed event did not credit" "$B4" "$(balance "$TA")"
hook payment.captured order_notours123 pay_WH5$RANDOM 900; check "unknown order -> 200 (ignored)" 200 "$HCODE"
check "unknown order did not credit" "$B4" "$(balance "$TA")"

echo "== Parallel webhooks credit once"
O4=$(neworder 2); P4=pay_WH6$RANDOM; B5=$(balance "$TA")
for i in 1 2 3 4; do hook payment.captured "$O4" "$P4" 200 & done; wait
check "4 parallel webhooks -> credited once (+2)" "$(num "$B5+2")" "$(balance "$TA")"

echo
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
