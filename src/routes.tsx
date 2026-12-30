import { Navigate, Outlet, type RouteObject, ScrollRestoration } from "react-router";
import { BillsPage } from "./features/bills/BillsPage";
import { GoalsPage } from "./features/goals/GoalsPage";
import { HomePage } from "./features/home/HomePage";
import { SettingsPage } from "./features/settings/SettingsPage";
import { ErrorPage } from "./features/shell/ErrorPage";
import { Shell } from "./features/shell/Shell";
import { SpendingPage } from "./features/spending/SpendingPage";
import { StartPage } from "./features/start/StartPage";
import { YearPage } from "./features/year/YearPage";

const screens: RouteObject[] = [
  { path: "/comecar", element: <StartPage />, errorElement: <ErrorPage /> },
  {
    element: <Shell />,
    errorElement: <ErrorPage />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/contas", element: <BillsPage /> },
      { path: "/gastos", element: <SpendingPage /> },
      { path: "/ano", element: <YearPage /> },
      { path: "/investimentos", element: <GoalsPage /> },
      { path: "/sonhos", element: <Navigate to="/investimentos" replace /> },
      { path: "/ajustes", element: <SettingsPage /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
];

const FromTheTop = () => (
  <>
    <Outlet />
    <ScrollRestoration />
  </>
);

export const routes: RouteObject[] = [{ element: <FromTheTop />, children: screens }];
