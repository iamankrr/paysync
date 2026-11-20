import assert from "node:assert/strict";
import test from "node:test";
import {
  SplitError,
  computeNetBalances,
  fromPaise,
  splitByPercent,
  splitEqual,
  splitExact,
  suggestSettlements,
  toPaise,
  type ExpenseRecord,
  type Share,
} from "./splits";

const sum = (shares: Share[]) => shares.reduce((t, s) => t + s.amountPaise, 0);

test("restaurant bill: Rahul paid 2000, Aman paid 1000, You paid 0 -> You pays Rahul 1000", () => {
  const total = toPaise(3000);
  const splits = splitEqual(total, ["rahul", "aman", "you"]);
  const net = computeNetBalances([
    {
      paidBy: [
        { userId: "rahul", amountPaise: toPaise(2000) },
        { userId: "aman", amountPaise: toPaise(1000) },
      ],
      splits,
    },
  ]);

  assert.equal(net.get("rahul"), 100000);
  assert.equal(net.get("aman"), 0);
  assert.equal(net.get("you"), -100000);
  assert.deepEqual(suggestSettlements(net), [
    { fromUserId: "you", toUserId: "rahul", amountPaise: 100000 },
  ]);
});

test("equal split: 100 rupees among 3 -> 33.34, 33.33, 33.33 and not a paisa lost", () => {
  const shares = splitEqual(10000, ["a", "b", "c"]);
  assert.deepEqual(
    shares.map((s) => s.amountPaise),
    [3334, 3333, 3333],
  );
  assert.equal(sum(shares), 10000);
});

test("exact split: rejects shares that do not add up to the total", () => {
  assert.throws(
    () =>
      splitExact(1000, [
        { userId: "a", amountPaise: 600 },
        { userId: "b", amountPaise: 300 },
      ]),
    SplitError,
  );
  const ok = splitExact(1000, [
    { userId: "a", amountPaise: 600 },
    { userId: "b", amountPaise: 400 },
  ]);
  assert.equal(sum(ok), 1000);
});

test("percentage split: 33.33 / 33.33 / 33.34 of 10 rupees uses largest remainder", () => {
  const shares = splitByPercent(1000, [
    { userId: "a", percent: 33.33 },
    { userId: "b", percent: 33.33 },
    { userId: "c", percent: 33.34 },
  ]);
  assert.deepEqual(
    shares.map((s) => s.amountPaise),
    [333, 333, 334],
  );
  assert.equal(sum(shares), 1000);
});

test("percentage split: rejects percentages that do not add up to 100", () => {
  assert.throws(
    () =>
      splitByPercent(1000, [
        { userId: "a", percent: 50 },
        { userId: "b", percent: 40 },
      ]),
    SplitError,
  );
});

test("toPaise: handles float noise and rejects 3 decimal places", () => {
  assert.equal(toPaise(19.99), 1999);
  assert.equal(toPaise(0.1 + 0.2), 30);
  assert.throws(() => toPaise(1.005), SplitError);
  assert.equal(fromPaise(1999), "19.99");
  assert.equal(fromPaise(5), "0.05");
});

test("settlement: A owes B and B owes C -> one direct transfer A to C", () => {
  const net = new Map([
    ["A", -10000],
    ["B", 0],
    ["C", 10000],
  ]);
  assert.deepEqual(suggestSettlements(net), [{ fromUserId: "A", toUserId: "C", amountPaise: 10000 }]);
});

test("recorded settlement clears the balance and no further suggestion is made", () => {
  const splits = splitEqual(300000, ["rahul", "aman", "you"]);
  const expense: ExpenseRecord = {
    paidBy: [
      { userId: "rahul", amountPaise: 200000 },
      { userId: "aman", amountPaise: 100000 },
    ],
    splits,
  };
  const net = computeNetBalances([expense], [{ fromUserId: "you", toUserId: "rahul", amountPaise: 100000 }]);

  for (const value of net.values()) {
    assert.equal(value, 0);
  }
  assert.deepEqual(suggestSettlements(net), []);
});

test("property: 300 random groups always settle to exactly zero in at most n-1 transfers", () => {
  let seed = 20261120;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const randInt = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));

  for (let run = 0; run < 300; run++) {
    const n = randInt(2, 7);
    const users = Array.from({ length: n }, (_, i) => `u${i}`);
    const expenses: ExpenseRecord[] = [];

    for (let k = 0, count = randInt(1, 8); k < count; k++) {
      const total = randInt(1, 500000);
      const payer = users[randInt(0, n - 1)];
      const mode = randInt(0, 2);
      let splits: Share[];

      if (mode === 0) {
        splits = splitEqual(total, users);
      } else if (mode === 1) {
        const cuts = Array.from({ length: n - 1 }, () => randInt(0, total)).sort((a, b) => a - b);
        const edges = [0, ...cuts, total];
        splits = splitExact(
          total,
          users.map((u, i) => ({ userId: u, amountPaise: edges[i + 1] - edges[i] })),
        );
      } else {
        const cuts = Array.from({ length: n - 1 }, () => randInt(0, 10000)).sort((a, b) => a - b);
        const edges = [0, ...cuts, 10000];
        splits = splitByPercent(
          total,
          users.map((u, i) => ({ userId: u, percent: (edges[i + 1] - edges[i]) / 100 })),
        );
      }

      assert.equal(sum(splits), total);
      expenses.push({ paidBy: [{ userId: payer, amountPaise: total }], splits });
    }

    const net = computeNetBalances(expenses);
    const transfers = suggestSettlements(net);
    assert.ok(transfers.length <= n - 1, `run ${run}: ${transfers.length} transfers for ${n} members`);

    const after = new Map(net);
    for (const t of transfers) {
      after.set(t.fromUserId, (after.get(t.fromUserId) ?? 0) + t.amountPaise);
      after.set(t.toUserId, (after.get(t.toUserId) ?? 0) - t.amountPaise);
    }
    for (const value of after.values()) {
      assert.equal(value, 0, `run ${run}: balance not zero after settlement`);
    }
  }
});
