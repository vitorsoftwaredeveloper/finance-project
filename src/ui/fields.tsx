import { ChevronDown } from "lucide-react";
import { type ComponentProps, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { monthName, monthsFrom } from "../domain/calendar";
import { limits } from "../domain/household";
import { type Cents, formatMoney, formatMoneyInput, maxCents, parseMoney, readMoney } from "../domain/money";

const inputStyle =
  "min-h-12 w-full min-w-0 rounded-xl border border-soft bg-surface px-4 text-base text-ink placeholder:text-soft";

type FieldProps = { label: string; children: (id: string) => ReactNode };

function Field({ label, children }: FieldProps) {
  const id = useId();
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children(id)}
    </div>
  );
}

type InputFieldProps = Omit<ComponentProps<"input">, "onChange"> & {
  label: string;
  onChange: (value: string) => void;
};

export function InputField({ label, onChange, ...props }: InputFieldProps) {
  return (
    <Field label={label}>
      {(id) => <input id={id} className={inputStyle} onChange={(event) => onChange(event.target.value)} {...props} />}
    </Field>
  );
}

type NameFieldProps = Pick<InputFieldProps, "onChange" | "placeholder"> & { value: string; optional?: boolean };

export const NameField = ({ optional = false, ...props }: NameFieldProps) => (
  <InputField label="Nome" {...props} {...(!optional && { required: true, pattern: ".*\\S.*" })} maxLength={limits.name} />
);

type DayFieldProps = Pick<InputFieldProps, "onChange"> & { label: string; description?: string; value: string };

export const DayField = ({ label, description = label, ...props }: DayFieldProps) => (
  <InputField label={label} aria-label={description} type="number" inputMode="numeric" min={1} max={limits.dueDay} required {...props} />
);

type SelectFieldProps<T extends string> = {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
};

export function SelectField<T extends string>({ label, value, options, onChange }: SelectFieldProps<T>) {
  return (
    <Field label={label}>
      {(id) => (
        <div className="relative">
          <select
            id={id}
            value={value}
            onChange={(event) => onChange(event.target.value as T)}
            className={`${inputStyle} appearance-none pr-11`}
          >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-soft" />
        </div>
      )}
    </Field>
  );
}

const monthOptions = monthsFrom("2024-01", 12).map((month, index) => ({
  value: String(index + 1),
  label: monthName(month),
}));

type MonthFieldProps = { value: string; onChange: (value: string) => void };

export const MonthField = (props: MonthFieldProps) => <SelectField label="Mês" options={monthOptions} {...props} />;

const formatHint = "Use só números, como 42,50.";

type MoneyFieldProps = {
  label: string;
  cents: Cents | null;
  onChange: (cents: Cents | null) => void;
  size?: "normal" | "hero";
  required?: boolean;
  allowZero?: boolean;
  max?: Cents;
  autoFocus?: boolean;
};

export function MoneyField({ label, cents, onChange, size = "normal", required = false, allowZero = false, max = maxCents, autoFocus = false }: MoneyFieldProps) {
  const [text, setText] = useState(cents === null ? "" : formatMoneyInput(cents));
  const input = useRef<HTMLInputElement>(null);
  const typed = readMoney(text);
  const unreadable = text !== "" && typed === null;
  const aboveMax = typed !== null && typed > max;
  const invalid = unreadable || aboveMax;
  const hint = aboveMax ? `O máximo é ${formatMoney(max)}.` : formatHint;
  const needsAmount = required && !allowZero && typed === 0;

  useEffect(() => {
    input.current?.setCustomValidity(invalid ? hint : needsAmount ? "Digite um valor maior que zero." : "");
  }, [invalid, hint, needsAmount]);

  const hero = size === "hero";
  return (
    <Field label={label}>
      {(id) => (
        <>
          <div
            className={`flex items-baseline gap-2 focus-within:border-green ${
              hero ? "border-b-2 border-soft pb-1" : `${inputStyle} items-center`
            }`}
          >
            <span className={hero ? "text-2xl text-soft" : "text-soft"}>R$</span>
            <input
              ref={input}
              id={id}
              required={required}
              data-autofocus={autoFocus || undefined}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              value={text}
              aria-invalid={invalid}
              aria-describedby={invalid ? `${id}-error` : undefined}
              onChange={(event) => {
                setText(event.target.value);
                onChange(parseMoney(event.target.value));
              }}
              onBlur={() => {
                const parsed = parseMoney(text);
                if (parsed !== null) setText(formatMoneyInput(parsed));
              }}
              className={`amount w-full min-w-0 bg-transparent outline-none placeholder:text-soft/60 ${
                hero ? "text-5xl font-bold" : ""
              }`}
            />
          </div>
          {invalid && (
            <p id={`${id}-error`} className="text-tomato">
              {hint}
            </p>
          )}
        </>
      )}
    </Field>
  );
}

type ChoiceProps<T extends string> = {
  label: string;
  value: T | null;
  options: { value: T; label: string; icon?: ReactNode }[];
  onChange: (value: T) => void;
  columns?: string;
};

export function Choice<T extends string>({ label, value, options, onChange, columns = "grid-cols-2" }: ChoiceProps<T>) {
  const name = useId();
  return (
    <fieldset className="grid min-w-0 gap-1.5">
      <legend className="mb-1.5 font-semibold">{label}</legend>
      <div className={`grid gap-2 ${columns}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className="pressable flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-line px-1 py-2 text-center text-[0.95rem] leading-tight has-checked:border-green has-checked:bg-green has-checked:font-bold has-checked:text-on-green has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-green"
          >
            <input
              type="radio"
              name={name}
              required
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.icon}
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
