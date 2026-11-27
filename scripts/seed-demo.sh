#!/bin/bash
# Demo data for PaySync. Backend must be running on localhost:4000.
# Usage: bash scripts/seed-demo.sh [TAG]
# TAG makes a fresh set of accounts (demo2@paysync.app ...) if the first set already exists.
API="${API:-http://localhost:4000/api}"
JSON="Content-Type: application/json"
TAG="$1"
PASS="Demo@1234"
E_DEMO="demo${TAG}@paysync.app"
E_RAHUL="rahul.demo${TAG}@paysync.app"
E_PRIYA="priya.demo${TAG}@paysync.app"
if [ -z "$TAG" ]; then P_DEMO=9810000001; P_RAHUL=9810000002; P_PRIYA=9810000003; else P_DEMO=""; P_RAHUL=""; P_PRIYA=""; fi

phone_json() { if [ -n "$1" ]; then printf ',"phone":"%s"' "$1"; fi; }
call() { # method path token body expectedCode [idempotencyKey]
  local args=(-s -o /tmp/seed.json -w "%{http_code}" -X "$1" "$API$2" -H "$JSON")
  [ -n "$3" ] && args+=(-H "Authorization: Bearer $3")
  [ -n "$4" ] && args+=(-d "$4")
  [ -n "$6" ] && args+=(-H "Idempotency-Key: $6")
  CODE=$(curl "${args[@]}")
  if [ "$CODE" != "$5" ]; then
    echo "STOP: $1 $2 gave $CODE (expected $5)"; cat /tmp/seed.json; echo; exit 1
  fi
}
jget() { node -pe "const j=JSON.parse(require('fs').readFileSync('/tmp/seed.json','utf8'));$1"; }

curl -sf "$API/health/db" > /dev/null || { echo "STOP: backend chal nahi raha"; exit 1; }

existing=$(curl -s -o /dev/null -w "%{http_code}" -X POST $API/auth/login -H "$JSON" -d "{\"email\":\"$E_DEMO\",\"password\":\"$PASS\"}")
if [ "$existing" = "200" ]; then
  echo "Demo data pehle se bana hua hai ($E_DEMO login chal raha hai)."
  echo "Naya set chahiye to: bash /tmp/seeddemo_run.sh 2   (demo2@paysync.app banega)"
  exit 0
fi

reg() { call POST /auth/register "" "$(printf '{"name":"%s","email":"%s"%s,"password":"%s"}' "$1" "$2" "$(phone_json "$3")" "$PASS")" 201; }
login_as() { call POST /auth/login "" "{\"email\":\"$1\",\"password\":\"$PASS\"}" 200; TOKEN_OUT=$(jget 'j.data.token'); ID_OUT=$(jget 'j.data.user.id'); }

echo "== 1. Users =="
reg "Demo User" "$E_DEMO" "$P_DEMO"
reg "Rahul Sharma" "$E_RAHUL" "$P_RAHUL"
reg "Priya Verma" "$E_PRIYA" "$P_PRIYA"
login_as "$E_DEMO";  T_DEMO=$TOKEN_OUT;  U_DEMO=$ID_OUT
login_as "$E_RAHUL"; T_RAHUL=$TOKEN_OUT; U_RAHUL=$ID_OUT
login_as "$E_PRIYA"; T_PRIYA=$TOKEN_OUT; U_PRIYA=$ID_OUT
echo "3 users ready"

echo "== 2. Wallet: top-ups aur transfers =="
KEY="seed-$$-$TAG"
call POST /wallet/topup "$T_DEMO"  '{"amount":25000}' 201 "$KEY-d"
call POST /wallet/topup "$T_RAHUL" '{"amount":5000}'  201 "$KEY-r"
call POST /wallet/topup "$T_PRIYA" '{"amount":3000}'  201 "$KEY-p"
call POST /wallet/send "$T_DEMO"  "{\"to\":\"$E_RAHUL\",\"amount\":1200,\"note\":\"Movie tickets\"}" 201 "$KEY-1"
call POST /wallet/send "$T_RAHUL" "{\"to\":\"$E_DEMO\",\"amount\":450,\"note\":\"Lunch share\"}" 201 "$KEY-2"
call POST /wallet/send "$T_PRIYA" "{\"to\":\"$E_DEMO\",\"amount\":800,\"note\":\"Cab fare\"}" 201 "$KEY-3"
echo "top-ups aur 3 transfers done"

echo "== 3. Expenses (3 mahine) =="
: > /tmp/seed_exp.txt
mdate() { node -e "
const back=Number(process.argv[1]), day=Number(process.argv[2]);
const t=new Date(Date.now()+330*60000);
const first=new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth()-back, 1));
const y=first.getUTCFullYear(), m=first.getUTCMonth();
const dim=new Date(Date.UTC(y, m+1, 0)).getUTCDate();
let d=Math.min(day, dim);
if (back===0) d=Math.min(d, t.getUTCDate());
console.log(y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0'));" "$1" "$2"; }
addexp() { # type amount description monthsBack day method [category]
  local catjson=""; [ -n "$7" ] && catjson=",\"category\":\"$7\""
  local dt; dt=$(mdate "$4" "$5")
  call POST /expenses "$T_DEMO" "{\"type\":\"$1\",\"amount\":$2,\"description\":\"$3\",\"paymentMethod\":\"$6\",\"date\":\"$dt\"$catjson}" 201
  echo "$4 $1 $2" >> /tmp/seed_exp.txt
}
# Is mahine
addexp INCOME 55000 "Monthly salary" 0 1 NET_BANKING
addexp INCOME 8000 "Freelance website project" 0 8 UPI
addexp EXPENSE 12000 "House rent" 0 3 NET_BANKING RENT
addexp EXPENSE 450 "Swiggy dinner" 0 2 UPI
addexp EXPENSE 380 "Zomato lunch" 0 5 UPI
addexp EXPENSE 1450 "Dinner at Barbeque Nation" 0 9 CARD
addexp EXPENSE 320 "Cafe coffee" 0 12 CASH
addexp EXPENSE 1250 "Blinkit groceries" 0 4 UPI
addexp EXPENSE 890 "BigBasket vegetables" 0 14 UPI
addexp EXPENSE 230 "Uber to office" 0 6 UPI
addexp EXPENSE 90 "Rapido bike ride" 0 10 UPI
addexp EXPENSE 800 "Petrol" 0 13 CARD
addexp EXPENSE 2499 "Amazon shoes" 0 7 CARD
addexp EXPENSE 649 "Netflix" 0 10 CARD
addexp EXPENSE 119 "Spotify" 0 10 CARD
addexp EXPENSE 1800 "Electricity bill" 0 11 NET_BANKING
addexp EXPENSE 399 "Jio recharge" 0 15 UPI
addexp EXPENSE 600 "PVR movie night" 0 16 UPI
addexp EXPENSE 340 "Apollo pharmacy" 0 17 CASH
# Pichhla mahina
addexp INCOME 55000 "Monthly salary" 1 1 NET_BANKING
addexp EXPENSE 12000 "House rent" 1 3 NET_BANKING RENT
addexp EXPENSE 520 "Swiggy dinner" 1 6 UPI
addexp EXPENSE 1800 "Blinkit groceries" 1 8 UPI
addexp EXPENSE 640 "Uber rides" 1 12 UPI
addexp EXPENSE 649 "Netflix" 1 10 CARD
addexp EXPENSE 1650 "Electricity bill" 1 11 NET_BANKING
addexp EXPENSE 1200 "Amazon order" 1 18 CARD
# Usse pichhla mahina
addexp INCOME 55000 "Monthly salary" 2 1 NET_BANKING
addexp EXPENSE 12000 "House rent" 2 3 NET_BANKING RENT
addexp EXPENSE 700 "Zomato dinner" 2 7 UPI
addexp EXPENSE 350 "Uber rides" 2 9 UPI
addexp EXPENSE 2100 "Flipkart clothes" 2 15 CARD
echo "$(wc -l < /tmp/seed_exp.txt | tr -d ' ') expense records added"

echo "== 4. Budgets =="
call PUT /budgets "$T_DEMO" '{"category":"ALL","limit":35000}' 200
call PUT /budgets "$T_DEMO" '{"category":"FOOD","limit":3000}' 200
call PUT /budgets "$T_DEMO" '{"category":"SHOPPING","limit":2000}' 200
call PUT /budgets "$T_DEMO" '{"category":"TRANSPORT","limit":1500}' 200
echo "4 budgets set"

echo "== 5. Group: Goa Trip =="
call POST /groups "$T_DEMO" '{"name":"Goa Trip"}' 201
GID=$(jget 'j.data.group.id')
call POST /groups/$GID/members "$T_DEMO" "{\"identifier\":\"$E_RAHUL\"}" 201
call POST /groups/$GID/members "$T_DEMO" "{\"identifier\":\"$E_PRIYA\"}" 201
call POST /groups/$GID/expenses "$T_DEMO" "{\"description\":\"Hotel booking\",\"amount\":9000,\"splitType\":\"EQUAL\",\"participants\":[\"$U_DEMO\",\"$U_RAHUL\",\"$U_PRIYA\"]}" 201
call POST /groups/$GID/expenses "$T_DEMO" "{\"description\":\"Restaurant dinner\",\"amount\":3000,\"splitType\":\"EQUAL\",\"participants\":[\"$U_DEMO\",\"$U_RAHUL\",\"$U_PRIYA\"],\"paidBy\":[{\"userId\":\"$U_RAHUL\",\"amount\":2000},{\"userId\":\"$U_DEMO\",\"amount\":1000}]}" 201
call POST /groups/$GID/expenses "$T_DEMO" "{\"description\":\"Scooter rental\",\"amount\":1500,\"splitType\":\"EXACT\",\"splits\":[{\"userId\":\"$U_DEMO\",\"amount\":600},{\"userId\":\"$U_RAHUL\",\"amount\":500},{\"userId\":\"$U_PRIYA\",\"amount\":400}],\"paidBy\":[{\"userId\":\"$U_PRIYA\",\"amount\":1500}]}" 201
echo "group aur 3 shared expenses done"

echo "== 6. Subscriptions =="
dplus() { node -e "const t=new Date(Date.now()+330*60000);t.setUTCDate(t.getUTCDate()+Number(process.argv[1]));console.log(t.toISOString().slice(0,10))" "$1"; }
call POST /subscriptions "$T_DEMO" "{\"name\":\"Netflix\",\"amount\":649,\"billingCycle\":\"MONTHLY\",\"nextPaymentDate\":\"$(dplus 3)\"}" 201
call POST /subscriptions "$T_DEMO" "{\"name\":\"Spotify\",\"amount\":119,\"billingCycle\":\"MONTHLY\",\"nextPaymentDate\":\"$(dplus 6)\"}" 201
call POST /subscriptions "$T_DEMO" "{\"name\":\"Amazon Prime\",\"amount\":1499,\"billingCycle\":\"YEARLY\",\"nextPaymentDate\":\"$(dplus 120)\"}" 201
call POST /subscriptions "$T_DEMO" "{\"name\":\"Gym membership\",\"amount\":1500,\"billingCycle\":\"MONTHLY\",\"nextPaymentDate\":\"$(dplus 15)\"}" 201
echo "4 subscriptions added"

echo "== 7. Verify =="
FAILS=0; TOTAL=0
ck() { TOTAL=$((TOTAL+1)); if [ "$2" = "$3" ]; then echo "  PASS  $1"; else echo "  FAIL  $1  (expected: $2, got: $3)"; FAILS=$((FAILS+1)); fi; }

call GET /wallet "$T_DEMO" "" 200;  ck "Demo wallet 25050" 25050 "$(jget 'Number(j.data.wallet.balance)')"
call GET /wallet "$T_RAHUL" "" 200; ck "Rahul wallet 5750" 5750 "$(jget 'Number(j.data.wallet.balance)')"
call GET /wallet "$T_PRIYA" "" 200; ck "Priya wallet 2200" 2200 "$(jget 'Number(j.data.wallet.balance)')"

EXPECT=$(node -e "const L=require('fs').readFileSync('/tmp/seed_exp.txt','utf8').trim().split('\n').map(l=>l.split(' '));let i=0,e=0;for(const [b,t,a] of L){if(b==='0'){if(t==='INCOME')i+=Number(a);else e+=Number(a)}}console.log(i+','+e)")
call GET /expenses/summary "$T_DEMO" "" 200
ck "is mahine ka income,expense script ke total se match" "$EXPECT" "$(jget "Number(j.data.income)+','+Number(j.data.expense)")"

call GET /budgets "$T_DEMO" "" 200
ck "budget status (Food almost used, Shopping exceeded)" "ALL:OK,FOOD:WARNING,SHOPPING:EXCEEDED,TRANSPORT:OK" "$(jget "j.data.budgets.map(b=>b.category+':'+b.status).sort().join()")"

call GET /groups/$GID "$T_DEMO" "" 200
ck "Goa Trip balances" "Demo User:5400,Priya Verma:-2900,Rahul Sharma:-2500" "$(jget "j.data.balances.map(b=>b.name+':'+Number(b.net)).sort().join()")"

call GET /subscriptions "$T_DEMO" "" 200
ck "subscriptions monthly cost" "2392.92" "$(jget 'j.data.summary.monthlyCost')"
ck "subscriptions yearly cost" "28715.00" "$(jget 'j.data.summary.yearlyCost')"
ck "2 subscriptions jaldi due" 2 "$(jget 'j.data.summary.dueSoonCount')"

ck "poore system ke wallets ka total zero" "0.00" "$(psql "${PSQL_URL:-paysync}" -t -A -c "SELECT SUM(balance) FROM wallets")"
ck "har wallet ka balance = uske ledger ka jod (mismatch 0)" 0 "$(psql "${PSQL_URL:-paysync}" -t -A -c "SELECT count(*) FROM wallets w WHERE w.balance <> COALESCE((SELECT SUM(CASE WHEN e.type = 'CREDIT' THEN e.amount ELSE -e.amount END) FROM ledger_entries e WHERE e.\"walletId\" = w.id), 0)")"

echo
echo "RESULT: $((TOTAL-FAILS))/$TOTAL checks passed"
[ "$FAILS" -eq 0 ] || exit 1
echo
echo "SEEDED OK"
echo "  Login:  $E_DEMO  /  $PASS"
echo "  Friends (same password): $E_RAHUL , $E_PRIYA"
