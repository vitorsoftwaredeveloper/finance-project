import { type ReactNode, useState } from "react";
import { clockDay, dayAndMonth, monthOf, shortDate, today } from "../../domain/calendar";
import { type Change, setPreferences, setWeekly } from "../../domain/changes";
import { type Household, amountIn } from "../../domain/household";
import type { Cents } from "../../domain/money";
import { saveBackup } from "../../store/backup";
import { change, replaceHousehold, useHousehold } from "../../store/householdStore";
import { Button } from "../../ui/Button";
import { Dialog, DialogForm } from "../../ui/Dialog";
import { InputField, MoneyField } from "../../ui/fields";
import { Page } from "../../ui/Page";
import { OpenBackup } from "./OpenBackup";

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="grid max-w-xl gap-4 border-b border-line pb-8 last:border-0">
    <h2 className="text-lg font-bold">{title}</h2>
    {children}
  </section>
);

const planOf = ({ weekly, openingCents, marginPercent, reserveMonths }: Household) => [weekly, openingCents, marginPercent, reserveMonths];

function PlanForm({ household }: { household: Household }) {
  const month = monthOf(today());
  const [weekly, setWeeklyCents] = useState<Cents | null>(amountIn(household.weekly, month));
  const [opening, setOpening] = useState<Cents | null>(household.openingCents);
  const [margin, setMargin] = useState(String(household.marginPercent));
  const [reserve, setReserve] = useState(String(household.reserveMonths));

  function savePlan() {
    if (weekly === null || opening === null) return;
    const apply: Change = (current) =>
      setPreferences({
        openingCents: opening,
        marginPercent: Number(margin),
        reserveMonths: Number(reserve),
      })(setWeekly(month, weekly)(current));
    change(apply, "Ajustes salvos");
  }

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        savePlan();
      }}
    >
      <MoneyField label="Para gastar por semana" cents={weekly} onChange={setWeeklyCents} required allowZero />
      <MoneyField label={`Quanto tinha no banco em ${dayAndMonth(household.startedOn)}?`} cents={opening} onChange={setOpening} required allowZero />
      <div className="grid gap-5 sm:grid-cols-2 sm:items-end sm:gap-3">
        <InputField label="Folga para imprevistos (%)" type="number" inputMode="numeric" min={0} max={100} required value={margin} onChange={setMargin} />
        <InputField label="Reserva (meses)" type="number" inputMode="numeric" min={1} max={24} required value={reserve} onChange={setReserve} />
      </div>
      <Button type="submit" className="sm:justify-self-start">
        Salvar ajustes
      </Button>
    </form>
  );
}

export function SettingsPage() {
  const household = useHousehold();
  const [erasing, setErasing] = useState(false);

  async function backup() {
    const savedOn = clockDay();
    const copy: Change = setPreferences({ lastBackupOn: savedOn });
    if (await saveBackup(copy(household), savedOn)) change(copy);
  }

  return (
    <Page title="Ajustes">
      <Section title="Cópia dos dados">
        <p>
          Seus dados ficam só neste aparelho.{" "}
          {household.lastBackupOn ? `Última cópia: ${shortDate(household.lastBackupOn)}.` : "Você ainda não tem cópia."}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Button onClick={() => void backup()}>Salvar cópia</Button>
          <OpenBackup label="Abrir cópia" />
        </div>
        <p className="text-soft">Quem abrir o arquivo consegue ler os dados.</p>
      </Section>

      <Section title="Planejamento">
        <PlanForm key={JSON.stringify(planOf(household))} household={household} />
      </Section>

      <Section title="Recomeçar">
        <Button tone="danger" onClick={() => setErasing(true)} className="-ml-5 justify-self-start">
          Apagar tudo
        </Button>
      </Section>

      {erasing && (
        <Dialog title="Apagar tudo?" onClose={() => setErasing(false)}>
          <DialogForm submitLabel="Apagar tudo" onSubmit={() => replaceHousehold(null)}>
            <p>Contas, gastos e sonhos somem deste aparelho. Sem uma cópia, não dá para recuperar.</p>
          </DialogForm>
        </Dialog>
      )}
    </Page>
  );
}
