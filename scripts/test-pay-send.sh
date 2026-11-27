#!/usr/bin/env bash
# Pay-with-card/UPI-and-send test. A (demo) pays B (rahul.demo) through Razorpay TEST orders; signatures are made locally from server/.env.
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
bal() { req GET /wallet "$1"; printf '%s' "$BODY" | jget data.wallet.balance; }
vsig() { printf '%s|%s' "$1" "$2" | openssl dgst -sha256 -hmac "$RAZORPAY_KEY_SECRET" | awk '{print $NF}'; }
verify() { # token order payment [signature override]
  local sig="${4:-$(vsig "$2" "$3")}"
  req POST /payments/verify "$1" "{\"razorpayOrderId\":\"$2\",\"razorpayPaymentId\":\"$3\",\"razorpaySignature\":\"$sig\"}"
}
sendorder() { # token to amount [note]
  req POST /payments/send-order "$1" "{\"to\":\"$2\",\"amount\":$3,\"note\":\"${4:-card test}\"}"
}
first() { printf '%s' "$BODY" | python3 -c '
import sys, json
items = json.load(sys.stdin)["data"]["items"]
print(("%s/%s/%s" % (items[0]["type"], items[0]["direction"], items[0]["paymentMethod"])) if items else "-")'; }

[ -n "$RAZORPAY_WEBHOOK_SECRET" ] && [ -n "$RAZORPAY_KEY_SECRET" ] || { echo "Razorpay secrets server/.env me nahi mile"; exit 1; }
echo "== Login"
TA=$(login demo@paysync.app); TB=$(login rahul.demo@paysync.app)
for t in "$TA" "$TB"; do [ -n "$t" ] || { echo "Login failed. Demo data seeded hai?"; exit 1; }; done
ok "2 demo users logged in"

echo "== Auth + validation"
req POST /payments/send-order "" '{"to":"rahul.demo@paysync.app","amount":5}'; check "no token -> 401" 401 "$CODE"
sendorder "$TA" "" 5; check "empty receiver rejected" yes "$([ "$CODE" = 400 ] || [ "$CODE" = 422 ] && echo yes || echo "no($CODE)")"
sendorder "$TA" rahul.demo@paysync.app 0; check "amount 0 rejected" yes "$([ "$CODE" = 400 ] || [ "$CODE" = 422 ] && echo yes || echo "no($CODE)")"
sendorder "$TA" rahul.demo@paysync.app 50001; check "amount 50001 rejected" yes "$([ "$CODE" = 400 ] || [ "$CODE" = 422 ] && echo yes || echo "no($CODE)")"
sendorder "$TA" demo@paysync.app 5; check "send to myself -> 400" 400 "$CODE"
sendorder "$TA" nobody-$RANDOM@example.com 5; check "unknown person -> 404" 404 "$CODE"

echo "== Create a real Razorpay test order for B"
A0=$(bal "$TA"); B0=$(bal "$TB")
sendorder "$TA" rahul.demo@paysync.app 5 "pay&send test"; check "send-order -> 201" 201 "$CODE"
O1=$(printf '%s' "$BODY" | jget data.orderId)
case "$O1" in order_*) ok "got Razorpay order id ($O1)";; *) bad "order id" "$BODY";; esac
check "amount in paise" 500 "$(printf '%s' "$BODY" | jget data.amount)"
[ -n "$(printf '%s' "$BODY" | jget data.recipientName)" ] && ok "recipientName present" || bad "recipientName" "missing"
check "key secret not in response" no "$(printf '%s' "$BODY" | grep -q "$RAZORPAY_KEY_SECRET" && echo yes || echo no)"
check "A balance unchanged after order only" "$A0" "$(bal "$TA")"
check "B balance unchanged after order only" "$B0" "$(bal "$TB")"

echo "== Verification security"
P1=pay_PS1$RANDOM
verify "$TA" "$O1" "$P1" deadbeef; check "wrong signature -> 400" 400 "$CODE"
check "B still unchanged" "$B0" "$(bal "$TB")"
verify "$TB" "$O1" "$P1"; check "other user cannot verify A's order -> 404" 404 "$CODE"
check "B still unchanged after that" "$B0" "$(bal "$TB")"

echo "== Valid payment credits A and forwards to B in one go"
verify "$TA" "$O1" "$P1"; check "valid signature -> 200" 200 "$CODE"
check "response has sent.transactionId" yes "$([ -n "$(printf '%s' "$BODY" | jget data.sent.transactionId)" ] && echo yes || echo no)"
check "replayed false on first" false "$(printf '%s' "$BODY" | jget data.replayed)"
check "A balance unchanged (paid in, sent out)" "$A0" "$(bal "$TA")"
check "B balance +5" "$(num "$B0+5")" "$(bal "$TB")"
req GET "/wallet/transactions?limit=2" "$TA"; check "A latest = TRANSFER/DEBIT via Razorpay" "TRANSFER/DEBIT/Razorpay (test mode)" "$(first)"
req GET "/wallet/transactions?limit=2" "$TB"; check "B latest = TRANSFER/CREDIT (receiver sees wallet)" "TRANSFER/CREDIT/PaySync wallet" "$(first)"

echo "== Replays never pay twice"
B1=$(bal "$TB")
verify "$TA" "$O1" "$P1"; check "same verify again -> 200" 200 "$CODE"
check "replayed true" true "$(printf '%s' "$BODY" | jget data.replayed)"
check "B not credited twice" "$B1" "$(bal "$TB")"

echo "== Browser closed: webhook sends the money"
sendorder "$TA" rahul.demo@paysync.app 3; O2=$(printf '%s' "$BODY" | jget data.orderId)
A2=$(bal "$TA"); B2=$(bal "$TB"); P2=pay_PS2$RANDOM
hook payment.captured "$O2" "$P2" 300; check "webhook -> 200" 200 "$HCODE"
check "B got +3 from webhook alone" "$(num "$B2+3")" "$(bal "$TB")"
check "A unchanged" "$A2" "$(bal "$TA")"
hook payment.captured "$O2" "$P2" 300; check "same webhook again -> 200" 200 "$HCODE"
check "B not credited twice" "$(num "$B2+3")" "$(bal "$TB")"
verify "$TA" "$O2" "$P2"; check "late browser verify -> 200" 200 "$CODE"
check "late verify did not pay again" "$(num "$B2+3")" "$(bal "$TB")"

echo "== Parallel verify + webhook pay only once"
sendorder "$TA" rahul.demo@paysync.app 2; O3=$(printf '%s' "$BODY" | jget data.orderId)
B3=$(bal "$TB"); P3=pay_PS3$RANDOM; S3=$(vsig "$O3" "$P3")
for i in 1 2 3; do
  ( curl -s -o /dev/null -X POST "$BASE/payments/verify" -H "Authorization: Bearer $TA" -H 'Content-Type: application/json' \
    -d "{\"razorpayOrderId\":\"$O3\",\"razorpayPaymentId\":\"$P3\",\"razorpaySignature\":\"$S3\"}" ) &
done
( payload=$(printf '{"event":"payment.captured","payload":{"payment":{"entity":{"id":"%s","order_id":"%s","amount":200,"currency":"INR","status":"captured"}}}}' "$P3" "$O3")
  curl -s -o /dev/null -X POST "$BASE/payments/webhook" -H 'Content-Type: application/json' -H "X-Razorpay-Signature: $(wsign "$payload")" --data-binary "$payload" ) &
wait
check "B credited once (+2)" "$(num "$B3+2")" "$(bal "$TB")"

echo "== Plain top-up still works"
req POST /payments/order "$TA" '{"amount":4}'; O4=$(printf '%s' "$BODY" | jget data.orderId); A4=$(bal "$TA"); B4=$(bal "$TB")
verify "$TA" "$O4" "pay_PS4$RANDOM"; check "top-up verify -> 200" 200 "$CODE"
check "top-up has no sent block" "" "$(printf '%s' "$BODY" | jget data.sent.transactionId)"
check "A +4" "$(num "$A4+4")" "$(bal "$TA")"
check "B unchanged by A's top-up" "$B4" "$(bal "$TB")"

echo
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
