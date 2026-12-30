export type Cents = number;

export const totalCents = (entries: { cents: Cents }[]) =>
  entries.reduce((total, { cents }) => total + cents, 0);

const wholeReais = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});
const reaisWithCents = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const plainNumber = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2 });

export const formatMoney = (cents: Cents) =>
  (cents % 100 === 0 ? wholeReais : reaisWithCents).format(cents / 100 + 0);

export const formatMoneyInput = (cents: Cents) => plainNumber.format(cents / 100);

export const maxCents = 100_000_000_000;

export function readMoney(text: string): Cents | null {
  const typed = text.replace(/R\$|\s/g, "");
  const usesDotAsDecimal = !typed.includes(",") && /^\d+\.\d{1,2}$/.test(typed);
  const normalized = usesDotAsDecimal ? typed : typed.replaceAll(".", "").replace(",", ".");
  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}

export function parseMoney(text: string): Cents | null {
  const cents = readMoney(text);
  return cents !== null && cents <= maxCents ? cents : null;
}
