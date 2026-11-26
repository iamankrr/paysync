#!/usr/bin/env bash
# Virtual card API test. Demo users: demo (A) / rahul.demo (B), password Demo@1234
BASE="${BASE:-http://localhost:4000/api}"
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
luhn() { python3 -c '
import sys
n = sys.argv[1].replace(" ", "")
s = 0
for i, ch in enumerate(reversed(n)):
    d = int(ch)
    if i % 2 == 1:
        d *= 2
        if d > 9: d -= 9
    s += d
print("valid" if n.isdigit() and len(n) == 16 and s % 10 == 0 else "invalid")' "$1"; }

echo "== Login"
TA=$(login demo@paysync.app); TB=$(login rahul.demo@paysync.app)
for t in "$TA" "$TB"; do [ -n "$t" ] || { echo "Login failed. Demo data seeded hai?"; exit 1; }; done
ok "2 demo users logged in"

echo "== Auth"
req GET /cards/me ""; check "card without token -> 401" 401 "$CODE"
req POST /cards/reveal "" '{"password":"x"}'; check "reveal without token -> 401" 401 "$CODE"
req POST /cards/freeze ""; check "freeze without token -> 401" 401 "$CODE"

echo "== My card"
req GET /cards/me "$TA"; check "get card -> 200" 200 "$CODE"
CID=$(printf '%s' "$BODY" | jget data.card.id); L4=$(printf '%s' "$BODY" | jget data.card.last4)
[ -n "$CID" ] && ok "card has an id" || bad "card id" "$BODY"
case "$L4" in [0-9][0-9][0-9][0-9]) ok "last4 is 4 digits ($L4)";; *) bad "last4" "$L4";; esac
case "$(printf '%s' "$BODY" | jget data.card.maskedNumber)" in *"$L4") ok "masked number ends with last4";; *) bad "masked number" "$BODY";; esac
case "$BODY" in *'"number"'*|*'"cvv"'*) bad "list response leaks number/cvv" "!!";; *) ok "no full number or CVV in normal response";; esac
check "status ACTIVE" ACTIVE "$(printf '%s' "$BODY" | jget data.card.status)"
req GET /cards/me "$TA"; check "same card on second call" "$CID" "$(printf '%s' "$BODY" | jget data.card.id)"

echo "== Reveal needs the password"
req POST /cards/reveal "$TA" '{"password":"WrongPass@1"}'; check "wrong password -> 403" 403 "$CODE"
req POST /cards/reveal "$TA" '{}'; check_any "missing password rejected" "400 422" "$CODE"
req POST /cards/reveal "$TA" '{"password":"Demo@1234"}'; check "right password -> 200" 200 "$CODE"
NUM=$(printf '%s' "$BODY" | jget data.number); CVV=$(printf '%s' "$BODY" | jget data.cvv)
check "card number passes Luhn and is 16 digits" valid "$(luhn "$NUM")"
case "${NUM//[^0-9]/}" in *"$L4") ok "revealed number ends with last4";; *) bad "number vs last4" "$NUM / $L4";; esac
case "$CVV" in [0-9][0-9][0-9]) ok "cvv is 3 digits";; *) bad "cvv" "$CVV";; esac
req POST /cards/reveal "$TA" '{"password":"Demo@1234"}'
check "same number every time (not random)" "$NUM" "$(printf '%s' "$BODY" | jget data.number)"

echo "== Freeze and unfreeze"
req POST /cards/freeze "$TA"; check "freeze -> 200" 200 "$CODE"
check "status FROZEN" FROZEN "$(printf '%s' "$BODY" | jget data.card.status)"
req POST /cards/reveal "$TA" '{"password":"Demo@1234"}'; check "reveal while frozen -> 403" 403 "$CODE"
req GET /cards/me "$TA"; check "frozen state persists" FROZEN "$(printf '%s' "$BODY" | jget data.card.status)"
req POST /cards/unfreeze "$TA"; check "unfreeze -> 200" 200 "$CODE"
check "status ACTIVE again" ACTIVE "$(printf '%s' "$BODY" | jget data.card.status)"
req POST /cards/reveal "$TA" '{"password":"Demo@1234"}'; check "reveal works after unfreeze" 200 "$CODE"

echo "== Physical card request"
req POST /cards/physical-request "$TA"; check_any "first request ok (or already requested earlier)" "200 409" "$CODE"
req POST /cards/physical-request "$TA"; check "second request -> 409" 409 "$CODE"
req GET /cards/me "$TA"; check "physicalRequested true" true "$(printf '%s' "$BODY" | jget data.card.physicalRequested)"

echo "== Cards are per user"
req GET /cards/me "$TB"; check "B gets a card -> 200" 200 "$CODE"
BID=$(printf '%s' "$BODY" | jget data.card.id)
if [ -n "$BID" ] && [ "$BID" != "$CID" ]; then ok "B has a different card id"; else bad "B card id" "B=$BID A=$CID"; fi

echo "== Password guessing is limited (uses B)"
LIMITED=no
for i in 1 2 3 4 5 6 7; do
  req POST /cards/reveal "$TB" '{"password":"WrongGuess@9"}'
  [ "$CODE" = "429" ] && LIMITED=yes
done
check "too many wrong passwords -> 429" yes "$LIMITED"
req POST /cards/reveal "$TB" '{"password":"Demo@1234"}'
check "even the right password is blocked while locked" 429 "$CODE"

echo
echo "RESULT: $PASS passed, $FAIL failed"
echo "(Note: rahul.demo reveal stays locked for ~10 minutes after this test. Normal.)"
[ "$FAIL" -eq 0 ]
