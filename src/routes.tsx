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
import { paths } from "./paths";

const screens: RouteObject[] = [
  { path: paths.start, element: <StartPage />, errorElement: <ErrorPage /> },
  {
    element: <Shell />,
    errorElement: <ErrorPage />,
    children: [
      { path: paths.home, element: <HomePage /> },
      { path: paths.bills, element: <BillsPage /> },
      { path: paths.spending, element: <SpendingPage /> },
      { path: paths.year, element: <YearPage /> },
      { path: paths.goals, element: <GoalsPage /> },
      { path: "/sonhos", element: <Navigate to={paths.goals} replace /> },
      { path: paths.settings, element: <SettingsPage /> },
    ],
  },
  { path: "*", element: <Navigate to={paths.home} replace /> },
];

const FromTheTop = () => (
  <>
    <Outlet />
    <ScrollRestoration />
  </>
);

export const routes: RouteObject[] = [{ element: <FromTheTop />, children: screens }];
