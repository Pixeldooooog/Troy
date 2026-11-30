// Customer purchase/redemption quotes already include any bank spread.
export function bankFees(bank: string, day: string) {
  if (bank === "icbc_acc_gold_buy") {
    const offer = day >= "2026-08-28" && day <= "2026-11-28";
    return {
      buy: offer ? "0" : "0.5",
      sell: "0.5",
      note: offer ? "promotion" : "standard",
      source: offer
        ? "https://www.zj.icbc.com.cn/page/1265601057947561984.html"
        : "https://v.icbc.com.cn/userfiles/resources/icbc/guijinshu/download/2025/grjcj.pdf",
    } as const;
  }
  if (bank === "cmb_gold_account_buy" || bank === "ccb_gold_accumulation")
    return {
      buy: "0",
      sell: "0",
      note: "spread",
      source:
        bank === "cmb_gold_account_buy"
          ? "https://market.cmbchina.com/personal/gjsgcpqb/gjsgcpqb.htm"
          : "https://group3.ccb.com/chn/attachDir/2025/11/2025111114563642410.pdf",
    } as const;
  // Partner-channel discounts can differ from a bank's direct product.
  return {
    buy: "0",
    sell: "0.4",
    note: "channel",
    source: "https://finance.caijing.com.cn/20260410/5152913.shtml",
  } as const;
}
