export const paths = {
  start: "/comecar",
  home: "/",
  bills: "/contas",
  spending: "/gastos",
  year: "/ano",
  goals: "/investimentos",
  settings: "/ajustes",
};

const incomeView = { ver: "entradas" };

export const incomesPath = `${paths.bills}?${new URLSearchParams(incomeView).toString()}`;

export const asksForIncomes = (search: URLSearchParams) => search.get("ver") === incomeView.ver;
