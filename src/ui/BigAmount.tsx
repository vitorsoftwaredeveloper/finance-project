import { type Cents, formatMoney } from "../domain/money";

const widthPerCharacter = 0.62;

type BigAmountProps = { cents: Cents; size?: number; className?: string; marked?: boolean };

export function BigAmount({ cents, size = 2.5, className = "text-green", marked = false }: BigAmountProps) {
  const text = formatMoney(cents);
  const fitting = `${100 / (text.length * widthPerCharacter)}cqi`;
  return (
    <p className="@container min-w-0">
      <span
        className={`amount inline-block leading-tight font-bold ${marked ? "marker" : ""} ${className}`}
        style={{ fontSize: `min(${size}rem, ${fitting})` }}
      >
        {text}
      </span>
    </p>
  );
}
