// Live socket test: B connect hota hai, A request bhejta hai, B ko turant event aana chahiye
const { io } = require("socket.io-client");
const [, , origin, api, tokenA, tokenB] = process.argv;
const out = (ok, msg) => console.log(`${ok ? "PASS" : "FAIL"} ${msg}`);
let failed = 0;
const done = (ok, msg) => { if (!ok) failed++; out(ok, msg); };

function connect(token) {
  return new Promise((resolve) => {
    const s = io(origin, { auth: { token }, transports: ["websocket"], reconnection: false });
    s.on("connect", () => resolve({ s, ok: true }));
    s.on("connect_error", (e) => resolve({ s, ok: false, err: e.message }));
  });
}

(async () => {
  const bad = await connect("not-a-real-token");
  done(!bad.ok && bad.err === "Unauthorized", "bad token rejected");
  bad.s.close();

  const none = await connect("");
  done(!none.ok, "empty token rejected");
  none.s.close();

  const b = await connect(tokenB);
  done(b.ok, "valid token connects");
  if (!b.ok) process.exit(1);

  const got = new Promise((resolve) => {
    b.s.on("notification:new", resolve);
    setTimeout(() => resolve(null), 4000);
  });
  const r = await fetch(`${api}/payment-requests`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tokenA}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "rahul.demo@paysync.app", amount: 7, note: "live-test" }),
  });
  const j = await r.json();
  const n = await got;
  done(!!n, "B got live event within 4s");
  done(n && n.type === "PAYMENT_REQUEST_RECEIVED", "event type PAYMENT_REQUEST_RECEIVED");
  done(n && /live-test/.test(n.body), "event body has note");
  // cleanup: A request cancel
  if (j && j.data && j.data.request) {
    await fetch(`${api}/payment-requests/${j.data.request.id}/cancel`, { method: "POST", headers: { Authorization: `Bearer ${tokenA}` } });
  }
  b.s.close();
  process.exit(failed ? 1 : 0);
})();
