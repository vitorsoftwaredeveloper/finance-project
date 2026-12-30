import { ChevronRight, Settings } from "lucide-react";
import { Fragment, useState } from "react";
import { Link } from "react-router";
import { dayNumber, daysBetween, monthName, monthOf, weekdayName } from "../../domain/calendar";
import { formatMoney } from "../../domain/money";
import { type Occurrence, unpaidBillsBefore, unpaidBillsIn } from "../../domain/occurrences";
import { goalTarget, monthProgress, savedInGoal, weekSummary } from "../../domain/summary";
import { useToday } from "../../store/clock";
import { useHousehold } from "../../store/householdStore";
import { BigAmount } from "../../ui/BigAmount";
import { Page } from "../../ui/Page";
import { Ribbon } from "../../ui/Ribbon";
import { EditOccurrenceDialog } from "../bills/EditOccurrenceDialog";
import { OccurrenceRow } from "../bills/OccurrenceRow";

const daysUntilReminder = 7;
const nextBillsShown = 4;

export function HomePage() {
  const household = useHousehold();
  const [editing, setEditing] = useState<Occurrence | null>(null);
  const today = useToday();
  const month = monthOf(today);
  const { plan, covered, contributed, used } = monthProgress(household, month);
  const parts = [
    { label: "Contas", cents: plan.bills },
    { label: "Dia a dia", cents: plan.daily },
    { label: "Sonhos", cents: plan.goals },
  ].filter(({ cents }) => cents > 0);
  const week = weekSummary(household, today);
  const unpaid = unpaidBillsIn(household, month);
  const upcoming = [...unpaidBillsBefore(household, month), ...unpaid];
  const missing = unpaid.reduce((total, { cents }) => total + cents, 0);
  const daysWithoutBackup = daysBetween(household.lastBackupOn ?? household.startedOn, today);
  const name = monthName(month);

  return (
    <Page
      title={name.charAt(0).toUpperCase() + name.slice(1)}
      aside={
        <Link to="/ajustes" aria-label="Ajustes" className="pressable -mr-2 grid size-12 place-items-center rounded-full wide:hidden">
          <Settings aria-hidden />
        </Link>
      }
    >
      {daysWithoutBackup > daysUntilReminder && (
        <Link to="/ajustes" className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-sun px-4 py-2 font-semibold text-ink">
          Salve uma cópia dos seus dados
          <ChevronRight aria-hidden className="shrink-0" />
        </Link>
      )}

      <div className="two-columns">
        <div className="grid gap-5 sm:gap-6">
          <section className="grid gap-3 rounded-2xl bg-mint p-4 sm:p-7">
            <h2 className="font-semibold">Preciso este mês</h2>
            <BigAmount cents={plan.needed} size={3} />
            {parts.length > 0 && (
              <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
                {parts.map(({ label, cents }) => (
                  <Fragment key={label}>
                    <dt>{label}</dt>
                    <dd className="amount text-right font-semibold">{formatMoney(cents)}</dd>
                  </Fragment>
                ))}
              </dl>
            )}
            <Ribbon size="large" label="Pago ou gasto" value={covered} total={plan.needed} />
            <p>
              <span className="amount font-semibold">{formatMoney(used)}</span>{" "}
              {contributed > 0 ? "pagos, gastos ou guardados" : "pagos ou gastos"}
            </p>
          </section>

          <div className="flex flex-wrap gap-x-8 gap-y-4">
            <section className="flex-1 basis-56">
              <h2 className="font-semibold">Posso gastar na semana</h2>
              {week.allowance === 0 ? (
                <Link to="/ajustes" className="flex min-h-12 items-center font-semibold text-green underline underline-offset-4">
                  Definir valor
                </Link>
              ) : (
                <>
                  <BigAmount cents={Math.max(0, week.left)} marked={week.left >= 0} />
                  <p className={week.left < 0 ? "font-semibold text-tomato" : "text-soft"}>
                    {week.left < 0
                      ? `Passou ${formatMoney(-week.left)}`
                      : `Até ${weekdayName(week.end).replace("-feira", "")}, dia ${dayNumber(week.end)}`}
                  </p>
                </>
              )}
            </section>
            <section className="flex-1 basis-40">
              <h2 className="font-semibold">Falta pagar</h2>
              <BigAmount cents={missing} size={2} className="text-ink" />
              <p className="text-soft">
                {unpaid.length === 1 ? "1 conta" : `${unpaid.length} contas`}
              </p>
            </section>
          </div>
        </div>

        <div className="grid gap-8">
          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Próximas contas</h2>
              <Link to="/contas" className="-mr-2 flex min-h-12 items-center px-2 font-semibold text-green underline underline-offset-4">
                {upcoming.length === 0 ? "Adicionar" : "Ver todas"}
              </Link>
            </div>
            <ul>
              {upcoming.slice(0, nextBillsShown).map((occurrence) => (
                <OccurrenceRow key={occurrence.key} occurrence={occurrence} today={today} onOpen={setEditing} />
              ))}
            </ul>
          </section>

          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Sonhos</h2>
              <Link to="/sonhos" className="-mr-2 flex min-h-12 items-center px-2 font-semibold text-green underline underline-offset-4">
                Guardar
              </Link>
            </div>
            <ul className="grid gap-4">
              {household.goals.map((goal) => (
                <li key={goal.id} className="grid gap-1.5">
                  <span className="flex flex-wrap justify-between gap-x-3">
                    <span className="min-w-0 wrap-anywhere">{goal.name}</span>
                    <span className="amount font-semibold">{formatMoney(savedInGoal(goal))}</span>
                  </span>
                  <Ribbon label={goal.name} value={savedInGoal(goal)} total={goalTarget(household, goal, month)} />
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      {editing && <EditOccurrenceDialog occurrence={editing} onClose={() => setEditing(null)} />}
    </Page>
  );
}
