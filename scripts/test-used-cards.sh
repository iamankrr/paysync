#!/usr/bin/env bash
# "Cards used to pay" test: list, privacy between users, delete rules, no sensitive fields. Rows are seeded straight into the DB (last4 9999).
BASE="${BASE:-http://localhost:4000/api}"
HERE="$(cd "$(dirname "$0")" && pwd)"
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
psqlq() { psql paysync -qAt -c "$1"; }
ids_of() { python3 -c '
import sys, json
try: items = json.load(sys.stdin)["data"]["cards"]
except Exception: items = []
print(" ".join(c["id"] for c in items if c.get("last4") == "9999"))'; }
shape_ok() { python3 -c '
import sys, json
allowed = {"id","network","last4","cardType","issuer","useCount","lastUsedAt"}
try: items = json.load(sys.stdin)["data"]["cards"]
except Exception: print("no"); sys.exit()
print("yes" if all(set(c) <= allowed and len(str(c.get("last4",""))) == 4 for c in items) else "no")'; }

echo "== Login"
TA=$(login demo@paysync.app); TB=$(login rahul.demo@paysync.app)
for t in "$TA" "$TB"; do [ -n "$t" ] || { echo "Login failed. Demo data seeded hai?"; exit 1; }; done
ok "2 demo users logged in"

echo "== Auth"
req GET /payments/cards ""; check "list without token -> 401" 401 "$CODE"
req DELETE /payments/cards/abc ""; check "delete without token -> 401" 401 "$CODE"

echo "== Seed one card for A"
psqlq "delete from used_cards where last4='9999'" >/dev/null
psqlq "insert into used_cards (id, \"userId\", network, last4, \"cardType\") select gen_random_uuid()::text, id, 'Visa', '9999', 'credit' from users where email='demo@paysync.app'" >/dev/null
req GET /payments/cards "$TA"; check "A list -> 200" 200 "$CODE"
AID=$(printf '%s' "$BODY" | ids_of)
[ -n "$AID" ] && ok "A sees the seeded card" || bad "A sees the seeded card" "not in list"
check "only brand/last4/type fields (no number, no cvv)" yes "$(printf '%s' "$BODY" | shape_ok)"

echo "== Privacy"
req GET /payments/cards "$TB"; check "B list -> 200" 200 "$CODE"
[ -z "$(printf '%s' "$BODY" | ids_of)" ] && ok "B does not see A's card" || bad "B does not see A's card" "leak"
req DELETE "/payments/cards/$AID" "$TB"; check "B cannot delete A's card -> 404" 404 "$CODE"
req GET /payments/cards "$TA"
[ -n "$(printf '%s' "$BODY" | ids_of)" ] && ok "A's card still there" || bad "A's card still there" "deleted by B"

echo "== Delete"
req DELETE /payments/cards/not-a-real-id "$TA"; check "unknown id -> 404" 404 "$CODE"
req DELETE "/payments/cards/$AID" "$TA"; check "A deletes own card -> 200" 200 "$CODE"
req GET /payments/cards "$TA"
[ -z "$(printf '%s' "$BODY" | ids_of)" ] && ok "card gone from list" || bad "card gone from list" "still listed"

psqlq "delete from used_cards where last4='9999'" >/dev/null
echo
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
