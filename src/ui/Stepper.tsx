import { Minus, Plus } from "lucide-react";
import { useId, useState } from "react";

type StepperProps = {
  label: string;
  detail: string;
  value: number;
  step: number;
  min: number;
  max: number;
  format: (value: number) => string;
  formatInput?: (value: number) => string;
  parse: (text: string) => number | null;
  onChange: (value: number) => void;
};

const button = "pressable grid size-12 shrink-0 place-items-center rounded-xl bg-mint text-green disabled:opacity-40";

export function Stepper({ label, detail, value, step, min, max, format, formatInput = String, parse, onChange }: StepperProps) {
  const id = useId();
  const [typed, setTyped] = useState<string | null>(null);
  const clamp = (next: number) => Math.min(max, Math.max(min, next));
  const typedValue = typed === null ? null : parse(typed);
  const invalid = typed !== null && typed !== "" && typedValue === null;

  function finishTyping() {
    if (typedValue !== null && clamp(typedValue) !== value) onChange(clamp(typedValue));
    setTyped(null);
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-line py-4 last:border-0">
      <div className="min-w-0 flex-1 basis-44">
        <label htmlFor={id} className="block font-semibold">
          {label}
        </label>
        <p id={`${id}-detail`} className={`text-[0.95rem] ${invalid ? "text-tomato" : "text-soft"}`}>
          {invalid ? "Use só números." : detail}
        </p>
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" aria-label={`Diminuir: ${label}`} disabled={value <= min} onClick={() => onChange(clamp(value - step))} className={button}>
          <Minus aria-hidden />
        </button>
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          aria-describedby={`${id}-detail`}
          aria-invalid={invalid}
          value={typed ?? format(value)}
          onFocus={(event) => {
            const input = event.currentTarget;
            setTyped(formatInput(value));
            requestAnimationFrame(() => input.select());
          }}
          onChange={(event) => setTyped(event.target.value)}
          onBlur={finishTyping}
          onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          className="amount min-h-12 w-32 min-w-0 rounded-xl bg-transparent text-center text-lg font-bold text-ink hover:bg-mint"
        />
        <button type="button" aria-label={`Aumentar: ${label}`} disabled={value >= max} onClick={() => onChange(clamp(value + step))} className={button}>
          <Plus aria-hidden />
        </button>
      </div>
    </li>
  );
}
