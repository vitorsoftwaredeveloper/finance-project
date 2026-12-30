import { formatMoney, type Cents } from "../domain/money";

type RibbonProps = { label: string; value: Cents; total: Cents; size?: "large" | "small" };

export function Ribbon({ label, value, total, size = "small" }: RibbonProps) {
  const percent = total > 0 ? Math.min(100, (value / total) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      aria-valuetext={`${formatMoney(value)} de ${formatMoney(total)}`}
      className={`overflow-hidden rounded-full bg-track ${size === "large" ? "h-5" : "h-2.5"}`}
    >
      <div
        className="h-full rounded-full bg-green transition-[clip-path] duration-500 ease-out"
        style={{ clipPath: `inset(0 ${100 - percent}% 0 0 round 99px)` }}
      />
    </div>
  );
}
