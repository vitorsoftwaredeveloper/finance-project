import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { addItem } from "./domain/changes";
import { type Household, newHousehold } from "./domain/household";
import { routes } from "./routes";
import { parse, serialize } from "./store/householdFile";
import { eraseEverything, replaceHousehold } from "./store/householdStore";

const bill = (name: string, direction: "in" | "out", cents: number) =>
  addItem({ name, direction, category: "casa", dueDay: 5, schedule: { kind: "monthly" }, startMonth: "2027-01", cents });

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
