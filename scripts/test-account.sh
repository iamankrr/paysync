#!/usr/bin/env bash
# Account safety test: profile, change password, sign-out-everywhere, forgot/reset password. Uses a throwaway user.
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
    -d "{\"email\":\"$1\",\"password\":\"${2:-Demo@1234}\"}" | python3 -c '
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


EMAIL="acct.test.$(date +%s)@paysync.app"
P1="Test@1234"; P2="Fresh@5678"; P3="Third@9012"

echo "== Setup throwaway user"
req POST /auth/register "" "{\"name\":\"Acct Tester\",\"email\":\"$EMAIL\",\"password\":\"$P1\"}"; check "register -> 201" 201 "$CODE"
T1=$(login "$EMAIL" "$P1"); [ -n "$T1" ] && ok "login" || { bad "login" "no token"; exit 1; }

echo "== Profile"
req GET /auth/me "$T1"; check "me -> 200" 200 "$CODE"
check "me has no tokenVersion leak" "" "$(printf '%s' "$BODY" | jget data.user.tokenVersion)"
req PATCH /auth/profile "$T1" '{"name":"Acct Renamed","phone":"9876501234"}'; check "update profile -> 200" 200 "$CODE"
check "name updated" "Acct Renamed" "$(printf '%s' "$BODY" | jget data.user.name)"
check "phone updated" "9876501234" "$(printf '%s' "$BODY" | jget data.user.phone)"
req PATCH /auth/profile "$T1" '{"name":"A","phone":""}'; check "short name -> 400" 400 "$CODE"
req PATCH /auth/profile "$T1" '{"name":"Acct Renamed","phone":"123"}'; check "bad phone -> 400" 400 "$CODE"
req PATCH /auth/profile "$T1" '{"name":"Acct Renamed","phone":""}'; check "clear phone -> 200" 200 "$CODE"
check "phone cleared" "" "$(printf '%s' "$BODY" | jget data.user.phone)"
req PATCH /auth/profile "" '{"name":"Nope"}'; check "profile without token -> 401" 401 "$CODE"

echo "== Change password"
req POST /auth/change-password "$T1" "{\"currentPassword\":\"wrong\",\"newPassword\":\"$P2\"}"; check "wrong current -> 400" 400 "$CODE"
req POST /auth/change-password "$T1" "{\"currentPassword\":\"$P1\",\"newPassword\":\"short\"}"; check "weak new -> 400" 400 "$CODE"
req POST /auth/change-password "$T1" "{\"currentPassword\":\"$P1\",\"newPassword\":\"$P1\"}"; check "same password -> 400" 400 "$CODE"
req GET /auth/me "$T1"; check "token still valid after failed attempts" 200 "$CODE"
req POST /auth/change-password "$T1" "{\"currentPassword\":\"$P1\",\"newPassword\":\"$P2\"}"; check "change -> 200" 200 "$CODE"
T2=$(printf '%s' "$BODY" | jget data.token)
[ -n "$T2" ] && ok "got fresh token" || bad "fresh token" "none"
req GET /auth/me "$T1"; check "OLD token rejected -> 401" 401 "$CODE"
req GET /auth/me "$T2"; check "NEW token works" 200 "$CODE"
[ -z "$(login "$EMAIL" "$P1")" ] && ok "old password login fails" || bad "old password login" "still works"
T3=$(login "$EMAIL" "$P2"); [ -n "$T3" ] && ok "new password login works" || bad "new password login" "failed"

echo "== Sign out everywhere"
req POST /auth/logout-all "$T3"; check "logout-all -> 200" 200 "$CODE"
T4=$(printf '%s' "$BODY" | jget data.token)
req GET /auth/me "$T2"; check "other session killed -> 401" 401 "$CODE"
req GET /auth/me "$T3"; check "caller's old token also killed (replaced) -> 401" 401 "$CODE"
req GET /auth/me "$T4"; check "returned token works" 200 "$CODE"
req POST /auth/logout-all "" ; check "logout-all without token -> 401" 401 "$CODE"

echo "== Forgot password"
req POST /auth/forgot-password "" '{"email":"nobody.here@paysync.app"}'; check "unknown email -> 200 (no leak)" 200 "$CODE"
check "unknown email gets no link" "" "$(printf '%s' "$BODY" | jget data.devResetLink)"
req POST /auth/forgot-password "" '{"email":"not-an-email"}'; check "invalid email -> 400" 400 "$CODE"
req POST /auth/forgot-password "" "{\"email\":\"$EMAIL\"}"; check "known email -> 200" 200 "$CODE"
L1=$(printf '%s' "$BODY" | jget data.devResetLink)
case "$L1" in *"/reset-password?token="*) ok "dev link returned" ;; *) bad "dev link" "got: $L1" ;; esac
TOK1="${L1##*token=}"
req POST /auth/forgot-password "" "{\"email\":\"$EMAIL\"}"
L2=$(printf '%s' "$BODY" | jget data.devResetLink); TOK2="${L2##*token=}"
[ "$TOK1" != "$TOK2" ] && ok "second request makes a new token" || bad "new token" "same"

echo "== Reset password"
req POST /auth/reset-password "" "{\"token\":\"$TOK1\",\"newPassword\":\"$P3\"}"; check "OLD (superseded) link -> 400" 400 "$CODE"
req POST /auth/reset-password "" "{\"token\":\"garbage-token-garbage-token\",\"newPassword\":\"$P3\"}"; check "garbage token -> 400" 400 "$CODE"
req POST /auth/reset-password "" "{\"token\":\"$TOK2\",\"newPassword\":\"weak\"}"; check "weak password -> 400" 400 "$CODE"
req POST /auth/reset-password "" "{\"token\":\"$TOK2\",\"newPassword\":\"$P3\"}"; check "valid reset -> 200" 200 "$CODE"
req POST /auth/reset-password "" "{\"token\":\"$TOK2\",\"newPassword\":\"$P1\"}"; check "link reuse -> 400" 400 "$CODE"
req GET /auth/me "$T4"; check "session from before reset killed -> 401" 401 "$CODE"
[ -z "$(login "$EMAIL" "$P2")" ] && ok "pre-reset password fails" || bad "pre-reset password" "still works"
T5=$(login "$EMAIL" "$P3"); [ -n "$T5" ] && ok "login with reset password" || bad "login with reset password" "failed"

echo; echo "RESULT $PASS passed, $FAIL failed"
[ "$FAIL" = 0 ]
