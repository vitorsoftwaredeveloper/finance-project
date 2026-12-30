import { type Month, monthNameFrom } from "../../domain/calendar";
import type { PlannedItem } from "../../domain/household";

export const wording = {
  in: {
    add: { title: "Nova entrada", placeholder: "Salário", day: "Dia em que entra", submit: "Adicionar entrada" },
    settled: "entrou",
    skipped: "Não entrou",
    late: "Era para entrar",
    action: "Marcar que entrou",
  },
  out: {
    add: { title: "Nova conta", placeholder: "Luz", day: "Dia do vencimento", submit: "Adicionar conta" },
    settled: "paga",
    skipped: "Não teve",
    late: "Venceu",
    action: "Marcar como paga",
  },
};

export const skippedText = (direction: PlannedItem["direction"], month: Month, currentMonth: Month) =>
  `${wording[direction].skipped} em ${monthNameFrom(currentMonth, month)}`;
