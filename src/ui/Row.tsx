import { ChevronDown, ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

type RowContentProps = {
  title: string;
  detail?: ReactNode;
  value: string;
  Icon?: LucideIcon;
  opens: "page" | "below";
};

function RowContent({ title, detail, value, Icon, opens }: RowContentProps) {
  const Chevron = opens === "page" ? ChevronRight : ChevronDown;
  return (
    <span className="flex min-h-16 flex-1 items-center gap-3 py-2 text-left">
      {Icon && <Icon aria-hidden className="shrink-0 text-green" />}
      <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
        <span className="min-w-0 flex-1 basis-32">
          <span className="block font-semibold wrap-anywhere">{title}</span>
          {detail && <span className="block text-[0.95rem] text-soft">{detail}</span>}
        </span>
        <span className="amount font-semibold">{value}</span>
      </span>
      <Chevron
        aria-hidden
        size={20}
        className={`shrink-0 text-soft ${opens === "below" ? "transition-transform duration-150 group-open:rotate-180" : ""}`}
      />
    </span>
  );
}

type RowProps = Omit<RowContentProps, "opens">;

const separated = "border-b border-line last:border-0";

export const LinkRow = ({ to, ...content }: RowProps & { to: string }) => (
  <li className={separated}>
    <Link to={to} className="flex">
      <RowContent {...content} opens="page" />
    </Link>
  </li>
);

export const ButtonRow = ({ onClick, ...content }: RowProps & { onClick: () => void }) => (
  <li className={separated}>
    <button type="button" onClick={onClick} className="flex w-full">
      <RowContent {...content} opens="page" />
    </button>
  </li>
);

export const ExpandableRow = ({ children, ...content }: RowProps & { children: ReactNode }) => (
  <li className={separated}>
    <details className="group">
      <summary className="flex list-none [&::-webkit-details-marker]:hidden">
        <RowContent {...content} opens="below" />
      </summary>
      {children}
    </details>
  </li>
);
