#!/usr/bin/env bash
# Recent contacts API test. Demo users: demo (A) / rahul.demo (B), password Demo@1234
BASE="${BASE:-http://localhost:4000/api}"
PASS=0; FAIL=0
ok()  { PASS=$((PASS+1)); echo "  PASS  $1"; }
bad() { FAIL=$((FAIL+1)); echo "  FAIL  $1   ($2)"; }
check() { if [ "$2" = "$3" ]; then ok "$1"; else bad "$1" "expected $2, got $3"; fi; }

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
# prints: count | first identifier | has_dupes | extra_keys | self_present  (self = $1 email)
analyse() { printf '%s' "$BODY" | python3 -c '
import sys, json
try: c = json.load(sys.stdin)["data"]["contacts"]
except Exception: print("ERR"); sys.exit()
ids = [x.get("identifier") for x in c]
print(len(c), ids[0] if ids else "-", "dupes" if len(set(ids)) != len(ids) else "nodupes",
      "badkeys" if any(set(x.keys()) != {"name", "identifier"} for x in c) else "keysok",
      "self" if sys.argv[1] in ids else "noself")' "$1"; }

echo "== Login"
TA=$(login demo@paysync.app); TB=$(login rahul.demo@paysync.app)
for t in "$TA" "$TB"; do [ -n "$t" ] || { echo "Login failed. Demo data seeded hai?"; exit 1; }; done
ok "2 demo users logged in"

echo "== Auth"
req GET /wallet/recent-contacts ""; check "no token -> 401" 401 "$CODE"

echo "== A pays B twice"
for i in 1 2; do
  req POST /wallet/send "$TA" '{"to":"rahul.demo@paysync.app","amount":1,"note":"contacts test"}' "ct-$RANDOM-$RANDOM-$i"
  case "$CODE" in 200|201) ok "payment $i accepted";; *) bad "payment $i" "got $CODE: $BODY";; esac
done

echo "== A's contacts"
req GET /wallet/recent-contacts "$TA"; check "200 OK" 200 "$CODE"
read -r N FIRST DUP KEYS SELF <<<"$(analyse demo@paysync.app)"
[ "$N" != "ERR" ] && [ "$N" -ge 1 ] && ok "at least 1 contact ($N)" || bad "contacts count" "$N"
[ "$N" -le 6 ] && ok "at most 6 contacts" || bad "max 6" "$N"
check "most recent payee is rahul" "rahul.demo@paysync.app" "$FIRST"
check "no duplicate people" nodupes "$DUP"
check "only name + identifier exposed" keysok "$KEYS"
check "own account not listed" noself "$SELF"

echo "== Privacy: B's list is B's own"
req GET /wallet/recent-contacts "$TB"; check "B gets 200" 200 "$CODE"
read -r N2 FIRST2 DUP2 KEYS2 SELF2 <<<"$(analyse rahul.demo@paysync.app)"
check "B's list has no B" noself "$SELF2"
[ "$FIRST2" != "rahul.demo@paysync.app" ] && ok "B not shown own email first" || bad "B privacy" "$FIRST2"

echo
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
