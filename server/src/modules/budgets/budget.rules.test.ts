import assert from "node:assert/strict";
import test from "node:test";
import { Prisma } from "@prisma/client";
import { classify } from "./budget.rules";

const D = (v: string) => new Prisma.Decimal(v);

test("classify: boundaries are exact (79.9 OK, 80 WARNING, 100 WARNING, 100.01 EXCEEDED)", () => {
  assert.deepEqual(classify(D("799"), D("1000")), { percent: 79.9, status: "OK" });
  assert.deepEqual(classify(D("800"), D("1000")), { percent: 80, status: "WARNING" });
  assert.deepEqual(classify(D("1000"), D("1000")), { percent: 100, status: "WARNING" });
  assert.deepEqual(classify(D("1000.01"), D("1000")), { percent: 100, status: "EXCEEDED" });
});

test("classify: nothing spent is OK, double the limit is EXCEEDED at 200%", () => {
  assert.deepEqual(classify(D("0"), D("500")), { percent: 0, status: "OK" });
  assert.deepEqual(classify(D("3000"), D("1500")), { percent: 200, status: "EXCEEDED" });
});

test("classify: 15449 of 20000 is 77.2% (rounded down) and OK", () => {
  assert.deepEqual(classify(D("15449"), D("20000")), { percent: 77.2, status: "OK" });
});
