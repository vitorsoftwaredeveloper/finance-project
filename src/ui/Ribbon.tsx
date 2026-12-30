import { formatMoney, type Cents } from "../domain/money";

type RibbonProps = { label: string; value: Cents; total: Cents };

export function Ribbon({ label, value, total }: RibbonProps) {
  const percent = total > 0 ? Math.min(100, (value / total) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      aria-valuetext={`${formatMoney(value)} de ${formatMoney(total)}`}
      className="h-3 overflow-hidden rounded-full bg-track"
    >
      <div
        className="h-full rounded-full bg-green transition-[clip-path] duration-500 ease-out"
        style={{ clipPath: `inset(0 ${100 - percent}% 0 0 round 99px)` }}
      />
    </div>
  );
}
