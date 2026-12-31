import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { contribute } from "./domain/goals";
import { addItem } from "./domain/itemChanges";
import { type Household, newHousehold } from "./domain/household";
import { routes } from "./routes";
import { parse, serialize } from "./store/householdFile";
import { eraseEverything, replaceHousehold } from "./store/householdStore";

const bill = (name: string, direction: "in" | "out", cents: number) =>
  addItem({ name, direction, category: "casa", dueDay: 5, repetition: { kind: "monthly" }, month: "2027-01", currentMonth: "2027-01", cents });

const sample = () => bill("Salário", "in", 500_000)(bill("Aluguel", "out", 180_000)(newHousehold("2027-01-01", 10_000)));

const stored = (): Household => {
  const file = parse(localStorage.getItem("meu-mes") ?? "");
  if (!file.ok) throw new Error("nothing stored");
  return file.household;
};

const open = (path: string) => render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const fill = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const dialog = () => within(screen.getByRole("dialog"));

beforeAll(() => {
  window.scrollTo = vi.fn();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-10T12:00:00") });
  localStorage.clear();
  sessionStorage.clear();
  eraseEverything();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("guides the first visit until the month is ready", async () => {
  open("/");
  fireEvent.click(await screen.findByRole("button", { name: "Começar" }));
  await screen.findByRole("heading", { name: "Quanto entra por mês?" });
  fill("Valor", "5000");
  for (const question of [/contas chegam todo mês/, /uma vez por ano/, /gastam por semana/, /guardar para um sonho/, /Tudo pronto/]) {
    press("Continuar");
    await screen.findByRole("heading", { name: question });
  }
  press("Ver meu mês");
  await screen.findByRole("heading", { name: "Janeiro" });
  expect(stored().items).toMatchObject([{ name: "Salário", amounts: [{ cents: 500_000 }] }]);
});

it("marks a bill as paid and undoes it", async () => {
  replaceHousehold(sample());
  open("/contas");
  fireEvent.click(await screen.findByRole("checkbox", { name: "Marcar como paga: Aluguel" }));
  expect(Object.values(stored().records)).toEqual([{ cents: 180_000, settledOn: "2027-01-10" }]);
  press("Desfazer");
  expect(stored().records).toEqual({});
});

it("still asks where a new amount applies after the repetition goes back to what it was", async () => {
  replaceHousehold(sample());
  open("/contas");
  fireEvent.click(await screen.findByRole("button", { name: /^Aluguel/ }));
  fireEvent.click(dialog().getByRole("radio", { name: "Só uma vez" }));
  fireEvent.click(dialog().getByRole("radio", { name: "Todo mês" }));
  fill("Valor", "2000");
  expect(dialog().getByRole("radio", { name: "Só em janeiro" })).toBeTruthy();
});

it("skips an income that did not come and keeps it repeating", async () => {
  replaceHousehold(sample());
  open("/contas?ver=entradas");
  fireEvent.click(await screen.findByRole("button", { name: /^Salário/ }));
  fireEvent.click(dialog().getByRole("button", { name: "Não entrou em janeiro" }));
  expect(await screen.findByText("Não entrou em janeiro")).toBeTruthy();
  expect(stored().items.find(({ name }) => name === "Salário")?.endMonth).toBeNull();
});

it("records an expense", async () => {
  replaceHousehold(sample());
  open("/gastos");
  fireEvent.click(await screen.findByRole("button", { name: "Lançar gasto" }));
  fill("Quanto foi?", "42,50");
  fireEvent.click(dialog().getByRole("radio", { name: /Mercado/ }));
  fireEvent.click(dialog().getByRole("button", { name: "Salvar" }));
  expect(stored().expenses).toMatchObject([{ cents: 4_250, category: "mercado", date: "2027-01-10" }]);
});

it("asks for the balance at the start of the month, before anything already settled", async () => {
  replaceHousehold({ ...sample(), startedOn: "2027-01-15" });
  open("/ajustes");
  expect(await screen.findByRole("button", { name: /^No banco em 1º de janeiro/ })).toBeTruthy();
});

it("accepts an opening balance in the red", async () => {
  replaceHousehold(sample());
  open("/ajustes");
  fireEvent.click(await screen.findByRole("button", { name: /^No banco em/ }));
  fireEvent.click(dialog().getByRole("radio", { name: "No vermelho" }));
  fill("Quanto devia?", "300");
  fireEvent.click(dialog().getByRole("button", { name: "Salvar" }));
  expect(stored().openingCents).toBe(-30_000);
});

it("asks before replacing everything with a copy", async () => {
  replaceHousehold(sample());
  const { container } = open("/ajustes");
  await screen.findByRole("heading", { name: "Ajustes" });
  const copy = new File([serialize(newHousehold("2027-01-01", 77_000), "2027-01-09")], "copia.json");
  const input = container.querySelector("input[type=file]");
  if (!input) throw new Error("file input missing");
  fireEvent.change(input, { target: { files: [copy] } });
  await screen.findByRole("dialog");
  expect(stored().items).toHaveLength(2);
  fireEvent.click(dialog().getByRole("button", { name: "Abrir cópia" }));
  await waitFor(() => expect(stored().items).toHaveLength(0));
});

it("offers a copy when a screen fails", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  replaceHousehold({ ...sample(), goals: null as unknown as Household["goals"] });
  open("/investimentos");
  expect(await screen.findByRole("heading", { name: "Algo deu errado" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Salvar cópia" })).toBeTruthy();
});

const chooseInstallments = (current: string, total: string) => {
  fireEvent.click(dialog().getByRole("radio", { name: "Parcelada" }));
  fill("Parcela atual", current);
  fill("Total de parcelas", total);
};

it("does not charge installments from before the bill was added", async () => {
  vi.setSystemTime(new Date("2027-05-10T12:00:00"));
  replaceHousehold(newHousehold("2027-01-01", 0));
  open("/contas");
  fireEvent.click(await screen.findByRole("button", { name: "Adicionar conta" }));
  fill("Nome", "Geladeira");
  fill("Valor", "250");
  chooseInstallments("5", "10");
  fireEvent.click(dialog().getByRole("button", { name: "Adicionar conta" }));
  expect(await screen.findByText(/parcela 5 de 10/)).toBeTruthy();
  expect(screen.queryByText(/De meses anteriores/)).toBeNull();
});

it("keeps earlier installments when only the total changes", async () => {
  vi.setSystemTime(new Date("2027-03-10T12:00:00"));
  const fridge = addItem({ name: "Geladeira", direction: "out", category: "casa", dueDay: 5, repetition: { kind: "installments", count: 10, current: 1 }, month: "2027-01", currentMonth: "2027-01", cents: 25_000 });
  replaceHousehold(fridge(newHousehold("2027-01-01", 0)));
  open("/contas");
  const [current] = await screen.findAllByRole("button", { name: /^Geladeira/ });
  if (!current) throw new Error("bill missing");
  fireEvent.click(current);
  fill("Total de parcelas", "12");
  fireEvent.click(dialog().getByRole("button", { name: "Salvar" }));
  expect(await screen.findByText(/parcela 3 de 12/)).toBeTruthy();
  expect(screen.getByText(/parcela 1 de 12/)).toBeTruthy();
});

it("ignores installment numbers typed before going back to a monthly bill", async () => {
  replaceHousehold(sample());
  open("/contas");
  fireEvent.click(await screen.findByRole("button", { name: /^Aluguel/ }));
  chooseInstallments("3", "10");
  fireEvent.click(dialog().getByRole("radio", { name: "Todo mês" }));
  fill("Valor", "2000");
  expect(dialog().getByRole("radio", { name: "Só em janeiro" })).toBeTruthy();
});

it("tells apart the same month of two years", async () => {
  const insurance = addItem({ name: "IPVA", direction: "out", category: "transporte", dueDay: 10, repetition: { kind: "yearly", monthNumber: 1 }, month: "2027-01", currentMonth: "2027-01", cents: 900_000 });
  replaceHousehold(insurance(sample()));
  open("/ano");
  expect(await screen.findByRole("heading", { name: "janeiro e janeiro de 2028 apertam" })).toBeTruthy();
  expect(screen.getByText("10 de janeiro de 2028")).toBeTruthy();
});

it("opens each screen from the top", async () => {
  replaceHousehold(sample());
  open("/contas");
  await screen.findByRole("heading", { name: "Contas" });
  vi.mocked(window.scrollTo).mockClear();
  fireEvent.click(screen.getAllByRole("link", { name: "Ano" })[0] as HTMLElement);
  await screen.findByRole("heading", { name: "Ano" });
  expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
});

it("keeps a skipped month skipped when the bill is edited", async () => {
  replaceHousehold(sample());
  open("/contas");
  fireEvent.click(await screen.findByRole("button", { name: /^Aluguel/ }));
  fireEvent.click(dialog().getByRole("button", { name: "Não teve em janeiro" }));
  press("Pagas");
  fireEvent.click(await screen.findByRole("button", { name: /^Aluguel/ }));
  fill("Nome", "Casa");
  fill("Valor", "2000");
  fireEvent.click(dialog().getByRole("button", { name: "Salvar" }));
  expect(await screen.findByText("Não teve em janeiro")).toBeTruthy();
  expect(Object.values(stored().records)).toEqual([{ cents: 0, settledOn: "2027-01-10" }]);
  expect(stored().items.find(({ name }) => name === "Casa")?.amounts).toEqual([{ from: "2027-01", cents: 200_000 }]);
});

it("does not count a skipped bill as paid", async () => {
  replaceHousehold(sample());
  open("/contas");
  fireEvent.click(await screen.findByRole("button", { name: /^Aluguel/ }));
  fireEvent.click(dialog().getByRole("button", { name: "Não teve em janeiro" }));
  press("Pagas");
  expect(await screen.findByText("0 contas pagas")).toBeTruthy();
});

it("keeps the dialog open on an outside tap after a saved amount is removed", async () => {
  const household = sample();
  const [reserve] = household.goals;
  if (!reserve) throw new Error("reserve missing");
  replaceHousehold(contribute(reserve.id, "2027-01-05", 5_000)(household));
  open("/investimentos");
  fireEvent.click(await screen.findByRole("button", { name: "Editar Reserva de segurança" }));
  fireEvent.click(dialog().getByRole("button", { name: /^Tirar/ }));
  fireEvent.click(screen.getByRole("dialog"));
  expect(screen.queryByRole("dialog")).toBeTruthy();
});

it("says the maximum when an amount is too large", async () => {
  replaceHousehold(sample());
  open("/gastos");
  fireEvent.click(await screen.findByRole("button", { name: "Lançar gasto" }));
  fill("Quanto foi?", "9999999999999");
  expect(dialog().getByText(/^O máximo é/)).toBeTruthy();
  expect(dialog().queryByText(/Use só números/)).toBeNull();
});

it.each(["/", "/gastos"])("calls the money for the weeks free balance on %s", async (path) => {
  replaceHousehold(sample());
  open(path);
  expect((await screen.findAllByText("Saldo livre")).length).toBeGreaterThan(0);
  expect(screen.queryByText("Dia a dia")).toBeNull();
});

it("warns about a bank in the red even when no month is tight", async () => {
  const owing = { ...newHousehold("2027-01-01", 0), openingCents: -25_000 };
  const income = { name: "Salário", direction: "in", category: "outros", dueDay: 1, cents: 10_000 } as const;
  replaceHousehold(addItem({ ...income, repetition: { kind: "monthly" }, month: "2027-01", currentMonth: "2027-01" })(owing));
  open("/ano");
  expect(await screen.findByRole("heading", { name: "Banco no vermelho até fevereiro" })).toBeTruthy();
  expect(screen.queryByText("Nenhum mês aperta")).toBeNull();
});

it("shows both warnings when a month is tight and the bank is in the red", async () => {
  replaceHousehold({ ...bill("Escola", "out", 400_000)(sample()), openingCents: -90_000_000 });
  open("/ano");
  expect(await screen.findByRole("heading", { name: /aperta/ })).toBeTruthy();
  expect(screen.getByText("Banco no vermelho o ano todo")).toBeTruthy();
});

it("collapses the menu, keeps every destination named and expands it again", async () => {
  replaceHousehold(sample());
  open("/");
  await screen.findByRole("heading", { name: "Janeiro" });
  press("Retrair menu");
  const menu = within(screen.getAllByRole("navigation", { name: "Principal" })[0] as HTMLElement);
  expect(menu.getAllByRole("link").map(({ title }) => title)).toEqual(["Início", "Contas", "Resumo", "Ano", "Investimentos", "Ajustes"]);
  expect(menu.getByRole("button", { name: "Lançar gasto" })).toBeTruthy();
  press("Expandir menu");
  expect(screen.getByRole("button", { name: "Retrair menu" })).toBeTruthy();
});
