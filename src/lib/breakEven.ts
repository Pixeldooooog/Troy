export const emptyTrade = {
  bank: "icbc_acc_gold_buy",
  buyPrice: "",
  buyRate: "",
  amount: "",
  bought: "",
  buyFee: "",
  selling: "",
  rate: "",
  sellFee: "",
  price: "",
};
export type Trade = typeof emptyTrade;

// Work in cents, milligrams and basis points so a floating point error cannot
// move the minimum non-loss price across a cent boundary.
function scaled(raw: string, decimals: number): bigint | null {
  const value = raw.trim();
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  if (fraction.length > decimals) return null;
  return BigInt((whole || "0") + fraction.padEnd(decimals, "0"));
}

const ceil = (n: bigint, d: bigint) => (n + d - 1n) / d;
function nearest(n: bigint, d: bigint): bigint {
  return n < 0n ? -nearest(-n, d) : (2n * n + d) / (2n * d);
}

export function breakEven(trade: Trade) {
  if (!trade.amount.trim()) return { status: "empty" } as const;
  const amount = scaled(trade.amount, 2);
  const buy = scaled(trade.buyPrice, 2);
  const buyFee = scaled(trade.buyFee || "0", 2);
  const sellFee = scaled(trade.sellFee || "0", 2);
  const buyRate = scaled(trade.buyRate, 2);
  const rate = scaled(trade.rate, 2);
  const price = trade.price ? scaled(trade.price, 2) : null;
  const actual = trade.bought ? scaled(trade.bought, 4) : null;
  if (!buy && !trade.buyPrice && !actual) return { status: "missingQuote" } as const;
  if (!trade.rate || (!trade.buyRate && !actual)) return { status: "missingFees" } as const;
  if (
    !amount ||
    (!actual && !buy) ||
    (trade.bought && !actual) ||
    buyFee === null ||
    sellFee === null ||
    (!actual && buyRate === null) ||
    (buyRate ?? 0n) >= 10000n ||
    rate === null ||
    rate >= 10000n ||
    (trade.price && !price)
  )
    return { status: "invalid" } as const;
  // Keep the estimated weight as a fraction of a gram throughout the calculation.
  const weight = actual ?? amount * (10000n - (buyRate ?? 0n)) - buyFee * 10000n;
  const divisor = actual ? 10000n : buy! * 10000n;
  if (weight <= 0n) return { status: "invalid" } as const;
  const sold = trade.selling ? scaled(trade.selling, 4) : weight;
  const soldDivisor = trade.selling ? 10000n : divisor;
  if (!sold) return { status: "invalid" } as const;
  if (sold * divisor > weight * soldDivisor) return { status: "quantity" } as const;

  // Each gram sold carries its share of the original total debit.
  const costNumerator = amount * sold * divisor;
  const costDenominator = soldDivisor * weight;
  const afterFee = sold * (10000n - rate);
  const minimum = ceil((costNumerator + sellFee * costDenominator) * 10000n, weight * afterFee);
  const recover = ceil((amount + sellFee) * soldDivisor * 10000n, afterFee);
  const netDenominator = soldDivisor * 10000n;
  const net = (price ?? minimum) * afterFee - sellFee * netDenominator;
  return {
    status: "ready",
    minimum,
    recover,
    gramsToRecover: price
      ? ceil((amount + sellFee) * 10000n * 10000n, price * (10000n - rate))
      : null,
    canRecover:
      price !== null && price * (10000n - rate) * weight >= (amount + sellFee) * divisor * 10000n,
    net: nearest(net, netDenominator),
    profit: nearest(net * weight - costNumerator * 10000n, netDenominator * weight),
    grams: nearest(weight * 10000n, divisor),
    remaining: nearest((weight * soldDivisor - sold * divisor) * 10000n, divisor * soldDivisor),
  } as const;
}

export function decimalCents(value: bigint) {
  const magnitude = value < 0n ? -value : value;
  return (
    (value < 0n ? "−" : "") +
    (magnitude / 100n).toLocaleString("en-US") +
    "." +
    (magnitude % 100n).toString().padStart(2, "0")
  );
}
