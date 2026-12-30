import { type Cents, formatMoney } from "../domain/money";

export const Amount = ({ cents, strong = false }: { cents: Cents; strong?: boolean }) => (
  <span className={strong ? "amount font-semibold text-ink" : "amount"}>{formatMoney(cents)}</span>
);
