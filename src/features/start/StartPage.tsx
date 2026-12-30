import { ArrowLeft } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router";
import { monthOf, today } from "../../domain/calendar";
import { type CategoryId, type Schedule, newId } from "../../domain/household";
import { formatMoney } from "../../domain/money";
import { costOfLiving } from "../../domain/summary";
import { replaceHousehold, useStore } from "../../store/householdStore";
import { BigAmount } from "../../ui/BigAmount";
import { Button } from "../../ui/Button";
import { InputField, MoneyField } from "../../ui/fields";
import { DueDayField } from "../bills/DueDayField";
import { DamagedCopy } from "../settings/DamagedCopy";
import { OpenBackup } from "../settings/OpenBackup";
import { type DraftBill, SuggestionStep } from "./SuggestionStep";
import { type Answers, buildHousehold } from "./buildHousehold";
import { clearDraft, readDraft, writeDraft } from "./startDraft";

const draft = (name: string, category: CategoryId, schedule: Schedule, custom = false): DraftBill => ({
  id: newId(),
  name,
  category,
  schedule,
  custom,
  selected: custom,
  cents: null,
  dueDay: "10",
});

const monthly: Schedule = { kind: "monthly" };
const yearly = (monthNumber: number): Schedule => ({ kind: "yearly", monthNumber });

const emptyAnswers = (): Answers => ({
  income: null,
  incomeDay: "5",
  monthlyBills: [
    draft("Aluguel", "casa", monthly),
    draft("Luz", "casa", monthly),
    draft("Água", "casa", monthly),
    draft("Internet", "casa", monthly),
    draft("Escola", "escola", monthly),
  ],
  weekly: null,
  yearlyBills: [
    draft("IPVA", "transporte", yearly(1)),
    draft("Material escolar", "escola", yearly(1)),
    draft("Seguro", "transporte", yearly(1)),
    draft("Natal", "presentes", yearly(12)),
  ],
  goalName: "",
  goalTarget: null,
  goalMonthly: null,
});

function Welcome({ damaged, onStart }: { damaged: boolean; onStart: () => void }) {
  return (
    <>
      <p className="text-xl font-bold text-green">Meu Mês</p>
      <h1 className="text-4xl leading-tight font-bold sm:text-5xl">
        Quanto o mês custa e <span className="marker">para onde o dinheiro vai</span>
      </h1>
      <p className="text-lg text-soft">Grátis e sem cadastro. Seus dados ficam só neste aparelho.</p>
      {damaged && (
        <p role="alert" className="font-semibold text-tomato">
          Não consegui ler os dados deste aparelho. Abra a sua última cópia. Sem cópia, salve os dados danificados: talvez dê para recuperar.
        </p>
      )}
      <div className="grid gap-3">
        <Button onClick={onStart}>Começar</Button>
        <OpenBackup label="Já tenho uma cópia" />
        <DamagedCopy />
      </div>
    </>
  );
}

function OutdatedApp() {
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-lg content-start gap-6 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10 sm:pt-16">
      <title>Atualizar · Meu Mês</title>
      <h1 className="text-3xl font-bold">Atualize o Meu Mês</h1>
      <p>Seus dados estão salvos, mas foram gravados por uma versão mais nova do que esta.</p>
      <Button onClick={() => window.location.reload()}>Atualizar</Button>
    </main>
  );
}

type Step = { question: string; content: ReactNode };

export function StartPage() {
  const { household, problem } = useStore();
  const navigate = useNavigate();
  const { key: visit } = useLocation();
  const [search, setSearch] = useSearchParams();
  const [answers, setAnswers] = useState(() => readDraft() ?? emptyAnswers());
  useEffect(() => {
    if (household) clearDraft();
    else writeDraft(answers);
  }, [household, answers]);
  if (household) return <Navigate to="/" replace />;
  if (problem === "newer") return <OutdatedApp />;

  const answer = (changes: Partial<Answers>) => setAnswers((current) => ({ ...current, ...changes }));

  const steps: Step[] = [
    {
      question: "Quanto entra por mês?",
      content: (
        <>
          <MoneyField size="hero" label="Valor" cents={answers.income} onChange={(income) => answer({ income })} />
          <DueDayField label="Dia em que entra" value={answers.incomeDay} onChange={(incomeDay) => answer({ incomeDay })} />
        </>
      ),
    },
    {
      question: "Quais contas chegam todo mês?",
      content: (
        <>
          <p className="text-soft">IPVA e outras anuais vêm a seguir.</p>
          <SuggestionStep
            bills={answers.monthlyBills}
            onChange={(monthlyBills) => answer({ monthlyBills })}
            createCustom={() => draft("", "outros", monthly, true)}
          />
        </>
      ),
    },
    {
      question: "O que só aparece uma vez por ano?",
      content: (
        <SuggestionStep
          bills={answers.yearlyBills}
          onChange={(yearlyBills) => answer({ yearlyBills })}
          createCustom={() => draft("", "outros", yearly(1), true)}
        />
      ),
    },
    {
      question: "Quanto vocês gastam por semana no dia a dia?",
      content: (
        <div className="grid gap-4">
          <MoneyField
            size="hero"
            label="Mercado, transporte, lazer. Sem as contas fixas."
            cents={answers.weekly}
            onChange={(weekly) => answer({ weekly })}
          />
          <p className="text-soft">Não sabe? Divida o gasto do mês por 4.</p>
        </div>
      ),
    },
    {
      question: "Quer guardar para um sonho?",
      content: (
        <>
          <InputField label="Nome" value={answers.goalName} onChange={(goalName) => answer({ goalName })} placeholder="Viagem" maxLength={80} />
          <MoneyField label="Quanto custa" cents={answers.goalTarget} onChange={(goalTarget) => answer({ goalTarget })} required={answers.goalName.trim() !== "" || Boolean(answers.goalMonthly)} />
          <MoneyField label="Guardar por mês" cents={answers.goalMonthly} onChange={(goalMonthly) => answer({ goalMonthly })} />
        </>
      ),
    },
  ];

  const asked = Number(search.get("passo") ?? 0);
  const position = Number.isInteger(asked) && asked >= 0 && asked <= steps.length + 1 ? asked - 1 : -1;
  const goTo = (next: number) => setSearch(next < 0 ? {} : { passo: String(next + 1) });
  const goBack = () => (visit === "default" ? goTo(position - 1) : void navigate(-1));
  const step = steps[position];
  const built = buildHousehold(answers, today());
  const cost = costOfLiving(built, monthOf(today()));

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-lg content-start gap-6 px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-10 sm:pt-16">
      <title>Começar · Meu Mês</title>
      {position < 0 && <Welcome damaged={problem === "damaged"} onStart={() => goTo(0)} />}
      {position >= 0 && (
        <div className="flex items-center justify-between">
          <button type="button" onClick={goBack} className="pressable -ml-2 flex min-h-12 items-center gap-2 px-2 font-semibold">
            <ArrowLeft aria-hidden /> Voltar
          </button>
          {step && (
            <span className="text-soft">
              {position + 1} de {steps.length}
            </span>
          )}
        </div>
      )}
      {step && (
        <form
          key={position}
          className="grid gap-6"
          onSubmit={(event) => {
            event.preventDefault();
            goTo(position + 1);
          }}
        >
          <h1 className="text-3xl font-bold">{step.question}</h1>
          {step.content}
          <Button type="submit">Continuar</Button>
        </form>
      )}
      {position === steps.length && (
        <>
          <h1 className="text-3xl font-bold">Tudo pronto</h1>
          {cost > 0 && (
            <>
              <div>
                <p className="font-semibold">Custo de vida por mês</p>
                <BigAmount cents={cost} size={3} marked />
                <p className="text-soft">Já com {built.marginPercent}% de folga</p>
              </div>
              <p>
                Reserva de segurança: <strong className="amount">{formatMoney(cost * built.reserveMonths)}</strong>
              </p>
            </>
          )}
          <Button
            onClick={() => {
              replaceHousehold(built);
              void navigate("/");
            }}
          >
            Ver meu mês
          </Button>
        </>
      )}
    </main>
  );
}
