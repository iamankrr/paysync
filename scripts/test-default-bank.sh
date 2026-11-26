#!/usr/bin/env bash
# Default bank account test. Uses rahul.demo (B) and wipes B's linked banks first. demo (A) is only used for a security check.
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
# summary of B's list: "<n> <first_id> <defaults_count> <first_is_default>"
summ() { printf '%s' "$BODY" | python3 -c '
import sys, json
a = json.load(sys.stdin)["data"]["accounts"]
print(len(a), a[0]["id"] if a else "-", sum(1 for x in a if x.get("isDefault")), "yes" if a and a[0].get("isDefault") else "no")'; }
addbank() { req POST /banking/accounts "$TB" "{\"bankName\":\"$1\",\"holderName\":\"Rahul Sharma\",\"accountNumber\":\"9$(printf '%011d' $((RANDOM*RANDOM)))\",\"ifsc\":\"HDFC0001234\"}"; }

echo "== Login"
TA=$(login demo@paysync.app); TB=$(login rahul.demo@paysync.app)
for t in "$TA" "$TB"; do [ -n "$t" ] || { echo "Login failed. Demo data seeded hai?"; exit 1; }; done
ok "2 demo users logged in"

echo "== Auth"
req PATCH /banking/accounts/x/default ""; check "set default without token -> 401" 401 "$CODE"

echo "== Clean slate for B"
req GET /banking/accounts "$TB"
for id in $(printf '%s' "$BODY" | python3 -c 'import sys,json; print(" ".join(x["id"] for x in json.load(sys.stdin)["data"]["accounts"]))'); do req DELETE "/banking/accounts/$id" "$TB"; done
req GET /banking/accounts "$TB"; read -r N _ D _ <<<"$(summ)"; check "B has no accounts now" 0 "$N"

echo "== First account becomes default"
addbank "HDFC Bank"; check "add first -> 201" 201 "$CODE"
X=$(printf '%s' "$BODY" | jget data.account.id)
check "first account isDefault true" true "$(printf '%s' "$BODY" | jget data.account.isDefault)"
addbank "ICICI Bank"; check "add second -> 201" 201 "$CODE"
Y=$(printf '%s' "$BODY" | jget data.account.id)
check "second account isDefault false" false "$(printf '%s' "$BODY" | jget data.account.isDefault)"
req GET /banking/accounts "$TB"; read -r N F D FD <<<"$(summ)"
check "list has 2 accounts" 2 "$N"; check "first in list is the default" "$X" "$F"; check "exactly one default" 1 "$D"

echo "== Change default"
req PATCH "/banking/accounts/$Y/default" "$TB"; check "make second default -> 200" 200 "$CODE"
check "response says isDefault" true "$(printf '%s' "$BODY" | jget data.account.isDefault)"
req GET /banking/accounts "$TB"; read -r N F D FD <<<"$(summ)"
check "new default is listed first" "$Y" "$F"; check "still exactly one default" 1 "$D"

echo "== Security"
req PATCH "/banking/accounts/$X/default" "$TA"; check "other user cannot change B's default -> 404" 404 "$CODE"
req PATCH "/banking/accounts/does-not-exist/default" "$TB"; check "unknown id -> 404" 404 "$CODE"
req GET /banking/accounts "$TB"; read -r N F D FD <<<"$(summ)"; check "default unchanged after failed attempts" "$Y" "$F"

echo "== Removing the default promotes another"
req DELETE "/banking/accounts/$Y" "$TB"; check "delete default -> 200" 200 "$CODE"
req GET /banking/accounts "$TB"; read -r N F D FD <<<"$(summ)"
check "one account left" 1 "$N"; check "it became the default" yes "$FD"
req DELETE "/banking/accounts/$X" "$TB"; check "delete last -> 200" 200 "$CODE"
addbank "Axis Bank"; Z=$(printf '%s' "$BODY" | jget data.account.id)
check "first account after being empty is default again" true "$(printf '%s' "$BODY" | jget data.account.isDefault)"
req DELETE "/banking/accounts/$Z" "$TB"; check "cleanup" 200 "$CODE"

echo
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
