#!/usr/bin/env bash
# Security hardening test: headers, login brute-force limit, body size limit. Uses a random fake email, so real logins are never blocked.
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
hdr() { curl -s -D - -o /dev/null "$@"; }

echo "== Security headers"
H=$(hdr "$BASE/health")
echo "$H" | grep -qi '^x-content-type-options: nosniff' && ok "X-Content-Type-Options: nosniff" || bad "nosniff header" "missing"
echo "$H" | grep -qi '^x-powered-by' && bad "X-Powered-By hidden" "still sent" || ok "X-Powered-By hidden"
echo "$H" | grep -qi '^strict-transport-security' && ok "Strict-Transport-Security present" || bad "HSTS header" "missing"

echo "== Login brute-force limit (fake email, 10 failures allowed)"
FAKE="rl-$RANDOM$RANDOM@example.com"
LAST=""
for i in $(seq 1 10); do
  req POST /auth/login "" "{\"email\":\"$FAKE\",\"password\":\"WrongPass@1\"}"; LAST=$CODE
  [ "$CODE" = 429 ] && { bad "attempt $i not limited yet" "got 429 too early"; break; }
done
[ "$LAST" != 429 ] && ok "first 10 wrong attempts answered normally (last = $LAST)"
req POST /auth/login "" "{\"email\":\"$FAKE\",\"password\":\"WrongPass@1\"}"; check "11th wrong attempt -> 429" 429 "$CODE"
check "429 body has success=false" false "$(printf '%s' "$BODY" | jget success)"
H=$(hdr -X POST "$BASE/auth/login" -H 'Content-Type: application/json' -d "{\"email\":\"$FAKE\",\"password\":\"x\"}")
echo "$H" | grep -qi '^ratelimit' && ok "RateLimit headers on response" || bad "RateLimit headers" "missing"

echo "== Real users are not affected"
TA=$(login demo@paysync.app); [ -n "$TA" ] && ok "demo user can still log in" || bad "demo login" "blocked or failed"
TB=$(login rahul.demo@paysync.app); [ -n "$TB" ] && ok "rahul.demo can still log in" || bad "rahul.demo login" "blocked or failed"
req GET /wallet "$TA"; check "authenticated API call -> 200" 200 "$CODE"

echo "== Body size limit"
python3 -c "print('{\"email\":\"big@example.com\",\"password\":\"' + 'a'*200000 + '\"}')" > /tmp/paysync_big_body.json
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/auth/login" -H 'Content-Type: application/json' --data-binary @/tmp/paysync_big_body.json)
check "200 KB body rejected -> 413" 413 "$CODE"
rm -f /tmp/paysync_big_body.json

echo "== Webhook route still reachable (bad signature must be rejected, not 404/429)"
CODE=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/payments/webhook" -H 'Content-Type: application/json' -H 'x-razorpay-signature: bad' -d '{}')
check "webhook with bad signature -> 400, 401 or 403" yes "$([ "$CODE" = 400 ] || [ "$CODE" = 401 ] || [ "$CODE" = 403 ] && echo yes || echo "no($CODE)")"

echo
echo "PASS: $PASS   FAIL: $FAIL"
[ "$FAIL" -eq 0 ] && echo "ALL GOOD" || { echo "KUCH FAIL HUA, upar dekho"; exit 1; }
