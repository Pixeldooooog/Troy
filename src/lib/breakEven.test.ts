import { expect, it } from "vitest";
import { bankFees } from "./bankFees";
import { breakEven, emptyTrade } from "./breakEven";
const trade = {
  ...emptyTrade,
  amount: "5000",
  buyPrice: "755",
  buyRate: "0",
  rate: "0.5",
  price: "758.80",
};
it("estimates grams without rounding the cost basis", () => {
  expect(breakEven(trade)).toMatchObject({
    minimum: 75880n,
    recover: 75880n,
    grams: 66225n,
    remaining: 0n,
    net: 500004n,
  });
  expect(breakEven({ ...trade, selling: "6" })).toMatchObject({
    minimum: 75880n,
    recover: 83753n,
    net: 453004n,
    profit: 4n,
    remaining: 6225n,
  });
});
it("includes buy fees in the total debit and applies a flat sale fee once", () => {
  expect(
    breakEven({
      ...trade,
      amount: "1010",
      buyFee: "10",
      buyPrice: "100",
      selling: "5",
      price: "104",
      rate: "0",
      sellFee: "2",
    }),
  ).toMatchObject({ grams: 100000n, minimum: 10140n, recover: 20240n, net: 51800n, profit: 1300n });
  expect(breakEven({ ...trade, amount: "1000", buyPrice: "100", buyRate: "1" })).toMatchObject({
    grams: 99000n,
  });
});
it("requires channel terms and rejects overselling", () => {
  expect(breakEven({ ...trade, rate: "" }).status).toBe("missingFees");
  expect(breakEven({ ...trade, selling: "7" }).status).toBe("quantity");
  expect(bankFees(trade.bank, "2026-11-28").buy).toBe("0");
  expect(bankFees(trade.bank, "2026-11-29").buy).toBe("0.5");
});
