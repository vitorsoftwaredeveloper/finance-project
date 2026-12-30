import { isInvestment } from "../../domain/goals";
import type { Goal } from "../../domain/household";

export const wording = {
  dream: {
    form: { title: "Novo sonho", placeholder: "Viagem", monthly: "Guardar por mês", list: "Já guardado", taken: "Já usado" },
    add: { question: "Quanto vai guardar?", submit: "Guardar", done: "guardado" },
    take: { question: "Quanto vai usar?", submit: "Usar", done: "usado" },
  },
  investment: {
    form: { title: "Novo investimento", placeholder: "Tesouro Direto", monthly: "Investir por mês", list: "Já investido", taken: "Já retirado" },
    add: { question: "Quanto vai investir?", submit: "Investir", done: "investido" },
    take: { question: "Quanto vai retirar?", submit: "Retirar", done: "retirado" },
  },
};

export type GoalKind = keyof typeof wording;

export const kindOf = (goal: Goal): GoalKind => (isInvestment(goal) ? "investment" : "dream");
