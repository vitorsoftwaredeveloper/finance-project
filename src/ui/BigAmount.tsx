import { type Cents, formatMoney } from "../domain/money";

const widthPerCharacter = 0.62;

type BigAmountProps = { cents: Cents; size: number; marked?: boolean };

export function BigAmount({ cents, size, marked = false }: BigAmountProps) {
  const text = formatMoney(cents);
  const fitting = `${100 / (text.length * widthPerCharacter)}cqi`;
  return (
    <p className="@container min-w-0">
      <span
        className={`amount inline-block leading-tight font-bold ${marked ? "marker" : ""} text-green`}
        style={{ fontSize: `min(${size}rem, ${fitting})` }}
      >
        {text}
      </span>
    </p>
  );
}
