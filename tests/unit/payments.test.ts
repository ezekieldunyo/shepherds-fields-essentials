import { describe, expect, it, vi } from "vitest";
import { addNote, paymentProblem, progressFromPaystack } from "@/lib/payments";

vi.mock("@/lib/db", () => ({ db: {} }));

const order = {
  status: "PENDING",
  paymentStatus: "UNPAID",
  total: 12_500,
} as const;
const paid = { amount: 12_500, currency: "GHS", reference: "SFE-1-a" };

describe("paymentProblem", () => {
  it("finds nothing wrong with the right payment", () => {
    expect(paymentProblem(order, paid)).toBeNull();
  });

  it.each([
    ["too little", { amount: 12_499 }],
    ["too much", { amount: 12_501 }],
    ["another currency", { currency: "NGN" }],
  ])("doesn't accept %s", (_, change) => {
    expect(paymentProblem(order, { ...paid, ...change })).toContain(
      "Not marked as paid",
    );
  });

  it("flags a second payment for the same order", () => {
    expect(paymentProblem({ ...order, paymentStatus: "PAID" }, paid)).toContain(
      "Paid more than once",
    );
  });

  it("flags money for a cancelled order", () => {
    expect(paymentProblem({ ...order, status: "CANCELLED" }, paid)).toContain(
      "cancelled",
    );
  });
});

describe("addNote", () => {
  it("keeps earlier notes and doesn't repeat one", () => {
    const both = addNote(addNote(null, "one"), "two");
    expect(both).toBe("one\ntwo");
    expect(addNote(both, "two")).toBe(both);
  });
});

describe("progressFromPaystack", () => {
  it.each([
    ["success", "received"],
    ["failed", "unpaid"],
    ["abandoned", "unpaid"],
    ["ongoing", "waiting"],
    ["something-new", "waiting"],
  ])("%s means %s", (status, expected) => {
    expect(progressFromPaystack(status)).toBe(expected);
  });
});
