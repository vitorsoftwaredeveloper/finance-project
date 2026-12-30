import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { type Month, addMonths, monthTitle } from "../domain/calendar";

export const PageTitle = ({ title }: { title: string }) => <title>{`${title} · Meu Mês`}</title>;

type PageProps = { title: string; aside?: ReactNode; children: ReactNode };

export function Page({ title, aside, children }: PageProps) {
  return (
    <main id="conteudo" className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)] content-start gap-4 px-4 pt-2 pb-10 sm:gap-6 sm:px-6 sm:pt-4 wide:px-10 wide:pt-8">
      <PageTitle title={title} />
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-4">
        <h1 className="text-2xl font-bold">{title}</h1>
        {aside}
      </div>
      {children}
    </main>
  );
}

type MonthPickerProps = { month: Month; min: Month; max: Month; onChange: (month: Month) => void };

export function MonthPicker({ month, min, max, onChange }: MonthPickerProps) {
  const arrow = "pressable grid size-12 shrink-0 place-items-center rounded-full disabled:opacity-30";
  return (
    <div className="-mx-2 flex min-w-0 items-center">
      <button type="button" aria-label="Mês anterior" disabled={month <= min} onClick={() => onChange(addMonths(month, -1))} className={arrow}>
        <ChevronLeft aria-hidden />
      </button>
      <span aria-live="polite" className="w-32 min-w-0 shrink text-center font-semibold">
        {monthTitle(month)}
      </span>
      <button type="button" aria-label="Próximo mês" disabled={month >= max} onClick={() => onChange(addMonths(month, 1))} className={arrow}>
        <ChevronRight aria-hidden />
      </button>
    </div>
  );
}
