#!/usr/bin/env bash
# Notifications API + live socket test. Demo accounts: demo (A) / rahul.demo (B) / priya.demo (C), password Demo@1234
BASE="${BASE:-http://localhost:4000/api}"
ORIGIN="${BASE%/api}"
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

unread() { req GET /notifications "$1"; printf '%s' "$BODY" | jget data.unreadCount; }
has_type() { # token type -> count of that type in the list
  req GET "/notifications?limit=50" "$1"
  printf '%s' "$BODY" | python3 -c '
import sys, json
d = json.load(sys.stdin)["data"]["notifications"]
print(sum(1 for n in d if n["type"] == sys.argv[1]))' "$2"
}

echo "== Login"
TA=$(login demo@paysync.app); TB=$(login rahul.demo@paysync.app); TC=$(login priya.demo@paysync.app)
for t in "$TA" "$TB" "$TC"; do [ -n "$t" ] || { echo "Login failed. Demo data seeded hai?"; exit 1; }; done
ok "3 demo users logged in"

echo "== Auth"
req GET /notifications ""; check "list without token -> 401" 401 "$CODE"
req GET "/notifications?limit=0" "$TB"; check "limit=0 -> 400" 400 "$CODE"
req GET /notifications "$TB"; check "list -> 200" 200 "$CODE"

# B ke paas paisa ho
req GET /wallet "$TB"
BBAL=$(printf '%s' "$BODY" | jget data.wallet.balance)
python3 -c "import sys; sys.exit(0 if float('$BBAL') >= 50 else 1)" || req POST /wallet/topup "$TB" '{"amount":500}'

echo "== Request received -> notification"
B0=$(has_type "$TB" PAYMENT_REQUEST_RECEIVED); U0=$(unread "$TB")
req POST /payment-requests "$TA" '{"from":"rahul.demo@paysync.app","amount":12,"note":"notif-test"}'
check "create request -> 201" 201 "$CODE"
RID=$(printf '%s' "$BODY" | jget data.request.id)
sleep 0.5
B1=$(has_type "$TB" PAYMENT_REQUEST_RECEIVED); U1=$(unread "$TB")
check "B got +1 PAYMENT_REQUEST_RECEIVED" $((B0+1)) "$B1"
check "B unreadCount +1" $((U0+1)) "$U1"
req GET /notifications "$TB"
NID=$(printf '%s' "$BODY" | jget data.notifications.0.id)
check "newest has link /requests" "/requests" "$(printf '%s' "$BODY" | jget data.notifications.0.link)"

echo "== Pay -> requester notified"
P0=$(has_type "$TA" PAYMENT_REQUEST_PAID)
req POST "/payment-requests/$RID/pay" "$TB"; check "pay -> 201" 201 "$CODE"
sleep 0.5
check "A got PAYMENT_REQUEST_PAID" $((P0+1)) "$(has_type "$TA" PAYMENT_REQUEST_PAID)"
req POST "/payment-requests/$RID/pay" "$TB"; check "pay replay -> 200" 200 "$CODE"
sleep 0.5
check "replay does NOT notify again" $((P0+1)) "$(has_type "$TA" PAYMENT_REQUEST_PAID)"

echo "== Decline / Cancel"
D0=$(has_type "$TA" PAYMENT_REQUEST_DECLINED)
req POST /payment-requests "$TA" '{"from":"rahul.demo@paysync.app","amount":5}'; R2=$(printf '%s' "$BODY" | jget data.request.id)
req POST "/payment-requests/$R2/decline" "$TB"; check "decline -> 200" 200 "$CODE"; sleep 0.5
check "A got PAYMENT_REQUEST_DECLINED" $((D0+1)) "$(has_type "$TA" PAYMENT_REQUEST_DECLINED)"
C0=$(has_type "$TB" PAYMENT_REQUEST_CANCELLED)
req POST /payment-requests "$TA" '{"from":"rahul.demo@paysync.app","amount":6}'; R3=$(printf '%s' "$BODY" | jget data.request.id)
req POST "/payment-requests/$R3/cancel" "$TA"; check "cancel -> 200" 200 "$CODE"; sleep 0.5
check "B got PAYMENT_REQUEST_CANCELLED" $((C0+1)) "$(has_type "$TB" PAYMENT_REQUEST_CANCELLED)"

echo "== Send money -> MONEY_RECEIVED"
M0=$(has_type "$TB" MONEY_RECEIVED)
req POST /wallet/send "$TA" '{"to":"rahul.demo@paysync.app","amount":1,"note":"notif-send"}'
SEND_CODE=$CODE
if [ "$SEND_CODE" = "201" ] || [ "$SEND_CODE" = "200" ]; then
  sleep 0.5; check "B got MONEY_RECEIVED" $((M0+1)) "$(has_type "$TB" MONEY_RECEIVED)"
else bad "send money call" "HTTP $SEND_CODE (route /wallet/send? body: $BODY)"; fi

echo "== Mark read"
req POST "/notifications/$NID/read" "$TC"; check "C cannot mark B's notification -> 404" 404 "$CODE"
req POST "/notifications/not-a-uuid/read" "$TB"; check "bad id -> 400" 400 "$CODE"
UB=$(unread "$TB")
req POST "/notifications/$NID/read" "$TB"; check "mark read -> 200" 200 "$CODE"
check "unreadCount -1" $((UB-1)) "$(printf '%s' "$BODY" | jget data.unreadCount)"
req POST "/notifications/$NID/read" "$TB"; check "mark read twice -> 200 (idempotent)" 200 "$CODE"
req POST /notifications/read-all "$TB"; check "read-all -> 200" 200 "$CODE"
check "unread is 0 after read-all" 0 "$(unread "$TB")"

echo "== Live socket"
( cd "$(dirname "$0")/../server" && node scripts/socket-check.cjs "$ORIGIN" "$BASE" "$TA" "$TB" ) | sed 's/^/  /'
SOCK=${PIPESTATUS[0]}
check "socket-check exit code" 0 "$SOCK"

echo; echo "RESULT $PASS passed, $FAIL failed"
[ "$FAIL" = 0 ]
