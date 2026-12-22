import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";


import { BrowserRouter } from "react-router-dom";

import "./fonts.css";
import "./index.css";
import App from "./App";
import { TourProvider } from "./dashboard/_components/DashboardTour";
import { AuthProvider } from "./context/AuthContext";
import { applyThemeMode, getThemeMode } from "./lib/theme";
import { QueryClient } from "@tanstack/react-query";

const queryClient = new QueryClient();

// Before the first paint, so sign-in and sign-up follow the theme too.
applyThemeMode(getThemeMode());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <TourProvider>
            <App />
          </TourProvider>
        </QueryClientProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
