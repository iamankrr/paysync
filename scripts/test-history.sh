#!/usr/bin/env bash
# Transaction history filters test. demo (A) sends Rs 1 to rahul.demo (B), B tops up Rs 1.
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
print("" if d is None else str(d).lower() if isinstance(d, bool) else d)' "$1"; }

req() { # method path token [json-body] [idempotency-key]
  local args=(-s -w '\n%{http_code}' -X "$1" "$BASE$2")
  [ -n "$3" ] && args+=(-H "Authorization: Bearer $3")
  [ -n "$4" ] && args+=(-H 'Content-Type: application/json' -d "$4")
  [ -n "$5" ] && args+=(-H "Idempotency-Key: $5")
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
# summary of the list: "<count> <all_match_field_value|MIXED> <first_type>/<first_direction>"
allsame() { # field value -> yes/no (empty list counts as yes)
  printf '%s' "$BODY" | python3 -c '
import sys, json
f, v = sys.argv[1], sys.argv[2]
items = json.load(sys.stdin)["data"]["items"]
print("yes" if all(i.get(f) == v for i in items) else "no")' "$1" "$2"; }
first() { printf '%s' "$BODY" | python3 -c '
import sys, json
items = json.load(sys.stdin)["data"]["items"]
print(("%s/%s/%s" % (items[0]["type"], items[0]["direction"], items[0]["paymentMethod"])) if items else "-")'; }

echo "== Login"
TA=$(login demo@paysync.app); TB=$(login rahul.demo@paysync.app)
for t in "$TA" "$TB"; do [ -n "$t" ] || { echo "Login failed. Demo data seeded hai?"; exit 1; }; done
ok "2 demo users logged in"

echo "== Auth"
req GET /wallet/transactions ""; check "no token -> 401" 401 "$CODE"

echo "== Shape"
req GET /wallet/transactions "$TA"; check "default list -> 200" 200 "$CODE"
check "items have paymentMethod" yes "$(printf '%s' "$BODY" | python3 -c 'import sys,json; i=json.load(sys.stdin)["data"]["items"]; print("yes" if i and all("paymentMethod" in x and "gatewayPaymentId" in x for x in i) else "no")')"

echo "== Validation"
req GET "/wallet/transactions?status=bogus" "$TA"; check "bad status -> 400" 400 "$CODE"
req GET "/wallet/transactions?direction=bogus" "$TA"; check "bad direction -> 400" 400 "$CODE"
req GET "/wallet/transactions?type=bogus" "$TA"; check "bad type -> 400" 400 "$CODE"

echo "== Make fresh data"
req POST /wallet/send "$TA" '{"to":"rahul.demo@paysync.app","amount":1,"note":"history test"}' "hist-$RANDOM-$RANDOM"
check "A sends Rs 1 to B -> 201 or 200" yes "$([ "$CODE" = 201 ] || [ "$CODE" = 200 ] && echo yes || echo no)"
req POST /wallet/topup "$TB" '{"amount":1}' "hist-top-$RANDOM-$RANDOM"
check "B demo top-up Rs 1 -> 201 or 200" yes "$([ "$CODE" = 201 ] || [ "$CODE" = 200 ] && echo yes || echo no)"

echo "== Status filter"
req GET "/wallet/transactions?status=COMPLETED" "$TB"; check "COMPLETED -> 200" 200 "$CODE"
check "all items COMPLETED" yes "$(allsame status COMPLETED)"
req GET "/wallet/transactions?status=FAILED" "$TB"; check "FAILED -> 200" 200 "$CODE"
check "all items FAILED (or none)" yes "$(allsame status FAILED)"
req GET "/wallet/transactions?status=PENDING" "$TB"; check "PENDING -> 200" 200 "$CODE"
check "all items PENDING (or none)" yes "$(allsame status PENDING)"

echo "== Type filter"
req GET "/wallet/transactions?type=WITHDRAWAL" "$TB"; check "WITHDRAWAL -> 200" 200 "$CODE"
check "all items WITHDRAWAL (or none)" yes "$(allsame type WITHDRAWAL)"
req GET "/wallet/transactions?type=TOPUP" "$TB"; check "TOPUP -> 200" 200 "$CODE"
check "all items TOPUP" yes "$(allsame type TOPUP)"
check "latest top-up says Demo top-up" "TOPUP/CREDIT/Demo top-up" "$(first)"

echo "== Direction filter"
req GET "/wallet/transactions?type=TRANSFER&direction=CREDIT" "$TB"; check "B received -> 200" 200 "$CODE"
check "all items CREDIT" yes "$(allsame direction CREDIT)"
check "B latest received = TRANSFER/CREDIT" "TRANSFER/CREDIT/PaySync wallet" "$(first)"
req GET "/wallet/transactions?type=TRANSFER&direction=DEBIT" "$TA"; check "A sent -> 200" 200 "$CODE"
check "all items DEBIT" yes "$(allsame direction DEBIT)"
check "A latest sent = TRANSFER/DEBIT" "TRANSFER/DEBIT/PaySync wallet" "$(first)"

echo "== Privacy"
req GET "/wallet/transactions?direction=CREDIT&limit=50" "$TA"
check "A's CREDIT list never contains A's sends" yes "$(printf '%s' "$BODY" | python3 -c '
import sys, json
items = json.load(sys.stdin)["data"]["items"]
print("yes" if all(i["direction"] == "CREDIT" for i in items) else "no")')"

echo
echo "PASS: $PASS   FAIL: $FAIL"
[ "$FAIL" -eq 0 ] && echo "ALL GOOD" || { echo "KUCH FAIL HUA, upar dekho"; exit 1; }
