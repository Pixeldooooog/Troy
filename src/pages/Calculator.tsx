import { useT } from "@/i18n";
import { beijingDay } from "@/lib/format";
import { BANKS } from "@/lib/markets";
import { bankFees } from "@/lib/bankFees";
import { breakEven, decimalCents, emptyTrade, type Trade } from "@/lib/breakEven";
import type { Reading } from "@/lib/types";
import { useNow } from "@/hooks/useNow";

export function Calculator({
  trade,
  update,
  readings,
}: {
  trade: Trade;
  update: (trade: Trade) => void;
  readings: Reading[];
}) {
  const dict = useT(),
    t = dict.calc;
  const rule = bankFees(trade.bank, beijingDay(useNow()));
  const reading = readings.find((r) => r.market === trade.bank);
  const quote = reading?.status === "live" ? reading.quote : null;
  const buy = quote?.price.toFixed(2) ?? "";
  const redemption = quote?.redemption?.toFixed(2) ?? "";
  const effective = {
    ...trade,
    buyPrice: trade.buyPrice || buy,
    price: trade.price || redemption,
    buyRate: trade.buyRate || rule.buy,
    rate: trade.rate || rule.sell,
  };
  const result = breakEven(effective);
  const field = (key: Exclude<keyof Trade, "bank">, unit: string, placeholder: string) => (
    <label className="calc-field">
      <span>{t[key]}</span>
      <span className="calc-input">
        <input
          inputMode="decimal"
          maxLength={18}
          value={trade[key]}
          placeholder={placeholder}
          onChange={(e) => update({ ...trade, [key]: e.target.value })}
        />
        <small>{unit}</small>
      </span>
    </label>
  );
  const grams = (v: bigint) =>
    (v / 10000n).toString() + "." + (v % 10000n).toString().padStart(4, "0");
  const ready = result.status === "ready";
  const metric = (label: string, value: string, unit: string) => (
    <div>
      <h2>{label}</h2>
      <strong>{value}</strong> <small>{unit}</small>
    </div>
  );
  return (
    <>
      <header className="topbar">
        <h1>{t.title}</h1>
      </header>
      <div className="calc-layout">
        <section className="calc-section">
          <h2>{t.buy}</h2>
          <label className="calc-field">
            {t.bank}
            <select
              value={trade.bank}
              onChange={(e) =>
                update({ ...emptyTrade, bank: e.target.value, amount: trade.amount })
              }
            >
              {BANKS.map((id) => (
                <option key={id} value={id}>
                  {dict.markets[id]}
                </option>
              ))}
            </select>
          </label>
          {field("amount", t.yuan, "5000.00")}
          {field("buyPrice", t.perGram, buy || t.enter)}
          <p className="set-hint">{t.estimateHint}</p>
        </section>
        <section className="calc-section">
          <h2>{t.sell}</h2>
          {field("selling", "g", t.all)}
          {field("price", t.perGram, redemption || t.atMinimum)}
          <p className="set-hint">{t.saleHint}</p>
        </section>
        <section className="calc-section calc-fees">
          <h2>{t.fees}</h2>
          <p>{t[rule.note]}</p>
          {rule.source && <small className="mono">{new URL(rule.source).hostname}</small>}
          <div className="calc-rates">
            {field("buyRate", "%", rule.buy || t.enter)}
            {field("rate", "%", rule.sell || t.enter)}
          </div>
          <details>
            <summary>{t.adjust}</summary>
            {field("bought", "g", t.optional)}
            {field("buyFee", t.yuan, "0.00")}
            {field("sellFee", t.yuan, "0.00")}
          </details>
        </section>
        <section className="calc-result" aria-live="polite">
          {metric(t.weight, ready ? grams(result.grams) : "—", "g")}
          {metric(t.minimum, ready ? decimalCents(result.minimum) : "—", t.perGram)}
          {metric(t.recover, ready ? decimalCents(result.recover) : "—", t.perGram)}
          {metric(
            effective.price ? t.net : t.minimumNet,
            ready ? decimalCents(result.net) : "—",
            t.yuan,
          )}
          {metric(t.profit, ready ? decimalCents(result.profit) : "—", t.yuan)}
          {ready &&
            result.gramsToRecover !== null &&
            metric(
              t.toRecover,
              result.canRecover ? grams(result.gramsToRecover) : t.insufficient,
              result.canRecover ? "g" : "",
            )}
          {metric(t.remaining, ready ? grams(result.remaining) : "—", "g")}
          <p>{ready ? t.method : t[result.status]}</p>
        </section>
      </div>
    </>
  );
}
