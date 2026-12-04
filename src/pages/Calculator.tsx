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
  // `fallback` marks placeholders that the estimate really uses (live quote, published
  // rate), drawn like values; other placeholders are only examples.
  const field = (
    key: Exclude<keyof Trade, "bank">,
    unit: string,
    placeholder: string,
    fallback = false,
  ) => (
    <label className="calc-field">
      <span>{t[key]}</span>
      <span className={fallback ? "calc-input fallback" : "calc-input"}>
        <input
          inputMode="decimal"
          maxLength={18}
          value={trade[key]}
          placeholder={placeholder}
          autoFocus={key === "amount" && !trade.amount}
          onChange={(e) => update({ ...trade, [key]: e.target.value })}
        />
        <small>{unit}</small>
      </span>
    </label>
  );
  const grams = (v: bigint) =>
    (v / 10000n).toString() + "." + (v % 10000n).toString().padStart(4, "0");
  const ready = result.status === "ready";
  const metric = (label: string, value: string, unit: string, tone = "") => (
    <div>
      <h2>{label}</h2>
      <strong className={tone}>{value}</strong> <small>{unit}</small>
    </div>
  );
  const tone = (v: bigint) => (v > 0n ? "up" : v < 0n ? "down" : "");
  // Distance from the live redemption quote to the price that recovers the whole cost.
  const live = quote?.redemption != null ? BigInt(Math.round(quote.redemption * 100)) : null;
  const gap = ready && live ? result.recover - live : null;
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
          {field("amount", t.yuan, t.amountExample)}
          {field("buyPrice", t.perGram, buy || t.enter, !!buy)}
          <p className="set-hint">{t.estimateHint}</p>
        </section>
        <section className="calc-section">
          <h2>{t.sell}</h2>
          {field("selling", "g", t.all)}
          {field("price", t.perGram, redemption || t.atMinimum, !!redemption)}
          <p className="set-hint">{t.saleHint}</p>
        </section>
        <section className="calc-result" aria-live="polite">
          <div className="calc-hero">
            <h2>{t.recover}</h2>
            <strong>{ready ? decimalCents(result.recover) : "—"}</strong> <small>{t.perGram}</small>
            {gap !== null && (
              <p>
                {t.versusRedemption}{" "}
                <b>
                  {gap > 0n ? "+" : gap < 0n ? "−" : ""}
                  {decimalCents(gap < 0n ? -gap : gap)}
                </b>
                {" · "}
                {gap > 0n ? t.stillShort : t.alreadyThere}
              </p>
            )}
          </div>
          {metric(t.weight, ready ? grams(result.grams) : "—", "g")}
          {/* Selling everything makes the partial break-even equal the recovery price. */}
          {trade.selling &&
            metric(t.minimum, ready ? decimalCents(result.minimum) : "—", t.perGram)}
          {metric(
            effective.price ? t.net : t.minimumNet,
            ready ? decimalCents(result.net) : "—",
            t.yuan,
          )}
          {metric(
            t.profit,
            ready ? decimalCents(result.profit) : "—",
            t.yuan,
            ready ? tone(result.profit) : "",
          )}
          {ready &&
            result.gramsToRecover !== null &&
            (result.canRecover ? (
              metric(t.toRecover, grams(result.gramsToRecover), "g")
            ) : (
              <div>
                <h2>{t.toRecover}</h2>
                <em className="calc-state">{t.insufficient}</em>
              </div>
            ))}
          {metric(t.remaining, ready ? grams(result.remaining) : "—", "g")}
          <p>{ready ? t.method : t[result.status]}</p>
        </section>
        <section className="calc-section calc-fees">
          <h2>{t.fees}</h2>
          <p>{t[rule.note]}</p>
          {rule.source && (
            <small className="calc-source" title={rule.source}>
              {t.source} · {new URL(rule.source).hostname}
            </small>
          )}
          <div className="calc-rates">
            {field("buyRate", "%", rule.buy || t.enter, !!rule.buy)}
            {field("rate", "%", rule.sell || t.enter, !!rule.sell)}
          </div>
          <details>
            <summary>{t.adjust}</summary>
            {field("bought", "g", t.optional)}
            {field("buyFee", t.yuan, "0.00")}
            {field("sellFee", t.yuan, "0.00")}
          </details>
        </section>
      </div>
    </>
  );
}
