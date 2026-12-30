import { InputField } from "../../ui/fields";

type DueDayFieldProps = {
  label: string;
  description?: string;
  value: string;
  onChange: (value: string) => void;
};

export const DueDayField = ({ label, description = label, ...props }: DueDayFieldProps) => (
  <InputField label={label} aria-label={description} type="number" inputMode="numeric" min={1} max={31} required {...props} />
);
