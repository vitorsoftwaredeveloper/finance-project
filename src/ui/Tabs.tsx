type TabsProps<T extends string> = {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
};

export function Tabs<T extends string>({ label, value, options, onChange }: TabsProps<T>) {
  return (
    <div role="group" aria-label={label} className="@container flex gap-1 rounded-2xl bg-mint p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="pressable min-h-12 min-w-0 flex-auto rounded-xl px-1 font-bold text-green @max-[14rem]:text-[0.85rem] aria-pressed:bg-green aria-pressed:text-on-green"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
