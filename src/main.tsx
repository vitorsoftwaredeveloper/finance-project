import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Navigate, RouterProvider, createBrowserRouter } from "react-router";
import { BillsPage } from "./features/bills/BillsPage";
import { GoalsPage } from "./features/goals/GoalsPage";
import { HomePage } from "./features/home/HomePage";
import { SettingsPage } from "./features/settings/SettingsPage";
import { ErrorPage } from "./features/shell/ErrorPage";
import { Shell } from "./features/shell/Shell";
import { SpendingPage } from "./features/spending/SpendingPage";
import { StartPage } from "./features/start/StartPage";
import { YearPage } from "./features/year/YearPage";
import "./store/theme";
import "./styles.css";

const router = createBrowserRouter([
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
]);

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
}
