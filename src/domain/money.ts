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

const typedMoney = /^(?<reais>\d+|\d{1,3}(?:\.\d{3})+)(?:[.,](?<cents>\d{0,2}))?$/;

export function readMoney(text: string): Cents | null {
  const parts = typedMoney.exec(text.replace(/R\$|\s/g, ""))?.groups;
  if (!parts?.reais) return null;
  return Number(parts.reais.replaceAll(".", "")) * 100 + Number((parts.cents ?? "").padEnd(2, "0"));
}

export function parseMoney(text: string): Cents | null {
  const cents = readMoney(text);
  return cents !== null && cents <= maxCents ? cents : null;
}
