#!/usr/bin/env bash
# Banking API test: link bank, withdraw, idempotency, security. Demo users: demo (A) / rahul.demo (B), password Demo@1234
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
print("" if d is None else d)' "$1"; }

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
balance() { req GET /wallet "$1"; printf '%s' "$BODY" | jget data.wallet.balance; }
num() { python3 -c "print(round($1,2))"; }

echo "== Login"
TA=$(login demo@paysync.app); TB=$(login rahul.demo@paysync.app)
for t in "$TA" "$TB"; do [ -n "$t" ] || { echo "Login failed. Demo data seeded hai?"; exit 1; }; done
ok "2 demo users logged in"

echo "== Auth + validation"
req GET /banking/accounts ""; check "accounts without token -> 401" 401 "$CODE"
NUM="9$(printf '%011d' $((RANDOM*RANDOM)))"
req POST /banking/accounts "$TA" '{"bankName":"HDFC Bank","holderName":"Demo User","accountNumber":"12ab","ifsc":"HDFC0001234"}'
check_any "bad account number rejected" "400 422" "$CODE"
req POST /banking/accounts "$TA" "{\"bankName\":\"HDFC Bank\",\"holderName\":\"Demo User\",\"accountNumber\":\"$NUM\",\"ifsc\":\"BADIFSC\"}"
check_any "bad IFSC rejected" "400 422" "$CODE"

echo "== Link bank account"
req POST /banking/accounts "$TA" "{\"bankName\":\"HDFC Bank\",\"holderName\":\"Demo User\",\"accountNumber\":\"$NUM\",\"ifsc\":\"hdfc0001234\"}"
check "link account -> 201" 201 "$CODE"
AID=$(printf '%s' "$BODY" | jget data.account.id)
check "last4 stored" "${NUM: -4}" "$(printf '%s' "$BODY" | jget data.account.last4)"
check "ifsc uppercased" "HDFC0001234" "$(printf '%s' "$BODY" | jget data.account.ifsc)"
case "$BODY" in *"$NUM"*) bad "full account number NOT in response" "found it";; *) ok "full account number NOT in response";; esac
req POST /banking/accounts "$TA" "{\"bankName\":\"HDFC Bank\",\"holderName\":\"Demo User\",\"accountNumber\":\"$NUM\",\"ifsc\":\"HDFC0001234\"}"
check "same account again -> 409" 409 "$CODE"
req GET /banking/accounts "$TA"; check "list -> 200" 200 "$CODE"
case "$BODY" in *"$AID"*) ok "list contains new account";; *) bad "list contains new account" "missing";; esac
req GET /banking/accounts "$TB"
case "$BODY" in *"$AID"*) bad "B cannot see A's account" "leaked";; *) ok "B cannot see A's account";; esac

echo "== Withdraw"
B0=$(balance "$TA")
python3 -c "import sys; sys.exit(0 if float('$B0') >= 100 else 1)" || { req POST /wallet/topup "$TA" '{"amount":500}'; B0=$(balance "$TA"); }
KEY="wd-$(date +%s)-$RANDOM"
req POST /banking/withdraw "$TA" "{\"amount\":25,\"bankAccountId\":\"$AID\"}" "$KEY"
check "withdraw 25 -> 201" 201 "$CODE"
check "type WITHDRAWAL" WITHDRAWAL "$(printf '%s' "$BODY" | jget data.transaction.type)"
check "balance reduced by 25" "$(num "$B0-25")" "$(balance "$TA")"
req POST /banking/withdraw "$TA" "{\"amount\":25,\"bankAccountId\":\"$AID\"}" "$KEY"
check "replay same key -> 200" 200 "$CODE"
check "replay: balance unchanged" "$(num "$B0-25")" "$(balance "$TA")"
req POST /banking/withdraw "$TA" "{\"amount\":30,\"bankAccountId\":\"$AID\"}" "$KEY"
check "same key, different amount -> 422" 422 "$CODE"
req POST /banking/withdraw "$TA" "{\"amount\":0,\"bankAccountId\":\"$AID\"}"
check_any "amount 0 rejected" "400 422" "$CODE"
req POST /banking/withdraw "$TA" "{\"amount\":50001,\"bankAccountId\":\"$AID\"}"
check_any "amount above 50000 rejected" "400 422" "$CODE"
BAL=$(balance "$TA")
OVER=$(python3 -c "print(round(float('$BAL')+1,2))")
if python3 -c "import sys; sys.exit(0 if float('$OVER') <= 50000 else 1)"; then
  req POST /banking/withdraw "$TA" "{\"amount\":$OVER,\"bankAccountId\":\"$AID\"}"
  check "more than balance -> 422" 422 "$CODE"
  check "balance untouched after failure" "$BAL" "$(balance "$TA")"
else echo "  SKIP  insufficient-balance test (balance above 50000)"; fi

echo "== Security"
req POST /banking/withdraw "$TB" "{\"amount\":5,\"bankAccountId\":\"$AID\"}"
check "B cannot withdraw to A's account -> 404" 404 "$CODE"
req DELETE "/banking/accounts/$AID" "$TB"
check "B cannot delete A's account -> 404" 404 "$CODE"
req POST /banking/withdraw "" "{\"amount\":5,\"bankAccountId\":\"$AID\"}"
check "withdraw without token -> 401" 401 "$CODE"

echo "== Remove"
req DELETE "/banking/accounts/$AID" "$TA"; check "delete own account -> 200" 200 "$CODE"
req DELETE "/banking/accounts/$AID" "$TA"; check "delete again -> 404" 404 "$CODE"
req POST /banking/withdraw "$TA" "{\"amount\":5,\"bankAccountId\":\"$AID\"}"
check "withdraw to removed account -> 404" 404 "$CODE"

echo
echo "RESULT: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
