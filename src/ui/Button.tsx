import type { ComponentProps } from "react";

const tones = {
  primary: "bg-green text-on-green",
  quiet: "bg-mint text-green",
  plain: "text-green",
  danger: "text-tomato",
};

type ButtonProps = ComponentProps<"button"> & { tone?: keyof typeof tones };

export function Button({ tone = "primary", type = "button", className = "", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`pressable flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-2 font-bold ${tones[tone]} ${className}`}
      {...props}
    />
  );
}
