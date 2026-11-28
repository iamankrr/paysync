#!/usr/bin/env bash
# Two-factor authentication test. Uses brand-new throwaway users (never the demo users). TOTP codes are computed locally from the secret.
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
totp() { # secret [step offset]
  python3 - "$1" "${2:-0}" <<'PY'
import sys, base64, hmac, hashlib, struct, time
s = sys.argv[1].upper(); s += "=" * (-len(s) % 8)
key = base64.b32decode(s)
step = int(time.time() // 30) + int(sys.argv[2])
h = hmac.new(key, struct.pack(">Q", step), hashlib.sha1).digest()
o = h[-1] & 15
print("%06d" % ((struct.unpack(">I", h[o:o+4])[0] & 0x7fffffff) % 1000000))
PY
}
PW='Demo@1234'
# mkuser2fa -> sets EMAIL TOKEN SECRET BACKUP0..BACKUP7 with 2FA switched ON
mkuser2fa() {
  EMAIL="twofa.$(date +%s).$RANDOM@example.test"
  req POST /auth/register "" "{\"name\":\"Two Factor Test\",\"email\":\"$EMAIL\",\"password\":\"$PW\"}"
  TOKEN=$(login "$EMAIL")
  # login() above uses the demo password, same as PW
  req POST /auth/2fa/setup "$TOKEN" "{\"password\":\"$PW\"}"
  SECRET=$(printf '%s' "$BODY" | jget data.secret)
  URI=$(printf '%s' "$BODY" | jget data.otpauthUri)
  req POST /auth/2fa/enable "$TOKEN" "{\"code\":\"$(totp "$SECRET")\"}"
  ENABLE_CODE=$CODE
  for i in 0 1 2 3 4 5 6 7; do eval "BACKUP$i=\$(printf '%s' \"\$BODY\" | jget data.backupCodes.$i)"; done
}

echo "== Auth"
req GET /auth/2fa/status ""; check "status without token -> 401" 401 "$CODE"
req POST /auth/2fa/login "" '{"challengeToken":"x","code":"123456"}'; check "bad challenge shape -> 400" 400 "$CODE"

echo "== Setup and enable"
EMAIL="twofa.$(date +%s).$RANDOM@example.test"
req POST /auth/register "" "{\"name\":\"Two Factor Test\",\"email\":\"$EMAIL\",\"password\":\"$PW\"}"
check "register throwaway user -> 201" 201 "$CODE"
T0=$(login "$EMAIL"); [ -n "$T0" ] && ok "login before 2FA gives a token" || bad "login before 2FA gives a token" "empty"
req GET /auth/2fa/status "$T0"; check "status enabled=false" false "$(printf '%s' "$BODY" | jget data.enabled)"
req POST /auth/2fa/enable "$T0" '{"code":"123456"}'; check "enable before setup -> 400" 400 "$CODE"
req POST /auth/2fa/setup "$T0" '{"password":"WrongPass1"}'; check "setup with wrong password -> 400" 400 "$CODE"
req POST /auth/2fa/setup "$T0" "{\"password\":\"$PW\"}"; check "setup -> 200" 200 "$CODE"
S0=$(printf '%s' "$BODY" | jget data.secret); U0=$(printf '%s' "$BODY" | jget data.otpauthUri)
check "secret is 32 base32 characters" 32 "${#S0}"
case "$U0" in otpauth://totp/PaySync:*"secret=$S0"*issuer=PaySync*) ok "otpauth uri is correct";; *) bad "otpauth uri is correct" "$U0";; esac
req POST /auth/2fa/enable "$T0" '{"code":"000000"}'; check "enable with wrong code -> 400" 400 "$CODE"
req POST /auth/2fa/enable "$T0" "{\"code\":\"$(totp "$S0")\"}"; check "enable with right code -> 200" 200 "$CODE"
BC=$(printf '%s' "$BODY" | python3 -c 'import sys,json; d=json.load(sys.stdin)["data"]["backupCodes"]; print(len(d), len(set(d)))')
check "8 different backup codes" "8 8" "$BC"
req GET /auth/2fa/status "$T0"; check "status enabled=true" true "$(printf '%s' "$BODY" | jget data.enabled)"
check "8 backup codes left" 8 "$(printf '%s' "$BODY" | jget data.backupCodesLeft)"
req POST /auth/2fa/setup "$T0" "{\"password\":\"$PW\"}"; check "setup again while on -> 409" 409 "$CODE"
echo "== Secret never stored in plain text"
if [ -n "$(psql paysync -qAt -c "select 1 from users where \"twoFactorSecretEnc\" = '$S0'")" ]; then bad "secret stored encrypted" "plain text in DB"; else ok "secret stored encrypted"; fi
if [ -n "$(psql paysync -qAt -c "select 1 from two_factor_backup_codes b join users u on u.id=b.\"userId\" where u.email='$EMAIL' and length(b.\"codeHash\") <> 64")" ]; then bad "backup codes stored hashed" "not a hash"; else ok "backup codes stored hashed"; fi

echo "== Login with 2FA"
req POST /auth/login "" "{\"email\":\"$EMAIL\",\"password\":\"$PW\"}"
check "password step -> 200" 200 "$CODE"
check "twoFactorRequired true" true "$(printf '%s' "$BODY" | jget data.twoFactorRequired)"
CH=$(printf '%s' "$BODY" | jget data.challengeToken)
check "no access token in that answer" "" "$(printf '%s' "$BODY" | jget data.token)"
req GET /wallet "$CH"; check "challenge token is not an access token -> 401" 401 "$CODE"
req POST /auth/2fa/login "" "{\"challengeToken\":\"$CH\",\"code\":\"111111\"}"; check "wrong code -> 401" 401 "$CODE"
req POST /auth/2fa/login "" "{\"challengeToken\":\"$(printf '%s' "$CH" | sed 's/.$/x/')\",\"code\":\"$(totp "$S0" 1)\"}"; check "tampered challenge -> 401" 401 "$CODE"
GOOD=$(totp "$S0" 1)
req POST /auth/2fa/login "" "{\"challengeToken\":\"$CH\",\"code\":\"$GOOD\"}"; check "right code -> 200" 200 "$CODE"
T1=$(printf '%s' "$BODY" | jget data.token); [ -n "$T1" ] && ok "got access token" || bad "got access token" "empty"
req GET /auth/me "$T1"; check "access token works -> 200" 200 "$CODE"
req POST /auth/login "" "{\"email\":\"$EMAIL\",\"password\":\"$PW\"}"; CH2=$(printf '%s' "$BODY" | jget data.challengeToken)
req POST /auth/2fa/login "" "{\"challengeToken\":\"$CH2\",\"code\":\"$GOOD\"}"; check "same code again (replay) -> 401" 401 "$CODE"
echo "== Backup codes"
# fresh user with 2FA on, so we know all 8 backup codes
mkuser2fa
check "helper user: enable -> 200" 200 "$ENABLE_CODE"
req POST /auth/login "" "{\"email\":\"$EMAIL\",\"password\":\"$PW\"}"; CHB=$(printf '%s' "$BODY" | jget data.challengeToken)
req POST /auth/2fa/login "" "{\"challengeToken\":\"$CHB\",\"code\":\"$BACKUP0\"}"; check "backup code works -> 200" 200 "$CODE"
TB=$(printf '%s' "$BODY" | jget data.token)
req POST /auth/2fa/login "" "{\"challengeToken\":\"$CHB\",\"code\":\"$BACKUP0\"}"; check "same backup code again -> 401" 401 "$CODE"
req POST /auth/2fa/login "" "{\"challengeToken\":\"$CHB\",\"code\":\"$(printf '%s' "$BACKUP1" | tr 'A-Z' 'a-z' | tr -d '-')\"}"; check "backup code, lower case without dash -> 200" 200 "$CODE"
req GET /auth/2fa/status "$TB"; check "6 backup codes left" 6 "$(printf '%s' "$BODY" | jget data.backupCodesLeft)"
req POST /auth/2fa/backup-codes "$TB" "{\"password\":\"WrongPass1\",\"code\":\"$BACKUP2\"}"; check "new codes need the right password -> 400" 400 "$CODE"
req POST /auth/2fa/backup-codes "$TB" "{\"password\":\"$PW\",\"code\":\"$BACKUP2\"}"; check "new backup codes -> 200" 200 "$CODE"
NEWB=$(printf '%s' "$BODY" | jget data.backupCodes.0)
req GET /auth/2fa/status "$TB"; check "8 backup codes left again" 8 "$(printf '%s' "$BODY" | jget data.backupCodesLeft)"
req POST /auth/login "" "{\"email\":\"$EMAIL\",\"password\":\"$PW\"}"; CHC=$(printf '%s' "$BODY" | jget data.challengeToken)
req POST /auth/2fa/login "" "{\"challengeToken\":\"$CHC\",\"code\":\"$BACKUP3\"}"; check "old backup code no longer works -> 401" 401 "$CODE"
echo "== Turning it off"
req POST /auth/2fa/disable "$TB" "{\"password\":\"WrongPass1\",\"code\":\"$NEWB\"}"; check "disable with wrong password -> 400" 400 "$CODE"
req POST /auth/2fa/disable "$TB" "{\"password\":\"$PW\",\"code\":\"111111\"}"; check "disable with wrong code -> 400" 400 "$CODE"
req POST /auth/2fa/disable "$TB" "{\"password\":\"$PW\",\"code\":\"$NEWB\"}"; check "disable with password + backup code -> 200" 200 "$CODE"
req GET /auth/2fa/status "$TB"; check "status enabled=false again" false "$(printf '%s' "$BODY" | jget data.enabled)"
req POST /auth/login "" "{\"email\":\"$EMAIL\",\"password\":\"$PW\"}"; check "normal login gives a token again" "" "$(printf '%s' "$BODY" | jget data.twoFactorRequired)"

echo "== Lock after 5 wrong codes"
mkuser2fa
req POST /auth/login "" "{\"email\":\"$EMAIL\",\"password\":\"$PW\"}"; CHL=$(printf '%s' "$BODY" | jget data.challengeToken)
for i in 1 2 3 4 5; do req POST /auth/2fa/login "" "{\"challengeToken\":\"$CHL\",\"code\":\"11111$i\"}"; done
check "5th wrong attempt -> 401" 401 "$CODE"
req POST /auth/2fa/login "" "{\"challengeToken\":\"$CHL\",\"code\":\"$BACKUP0\"}"; check "even a valid backup code is now refused -> 429" 429 "$CODE"
req POST /auth/2fa/login "" "{\"challengeToken\":\"$CHL\",\"code\":\"$(totp "$SECRET" 1)\"}"; check "valid authenticator code is refused too -> 429" 429 "$CODE"
echo "== Other things still work"
TD=$(login demo@paysync.app); [ -n "$TD" ] && ok "demo user login unchanged (no 2FA)" || bad "demo user login unchanged" "empty"
req GET /wallet "$TD"; check "demo wallet -> 200" 200 "$CODE"

echo
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
