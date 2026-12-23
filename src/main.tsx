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
import { MotionProvider } from "./lib/motion";
import { registerServiceWorker } from "./lib/push";
import { QueryClient } from "@tanstack/react-query";

const queryClient = new QueryClient();

// Before the first paint, so sign-in and sign-up follow the theme too.
applyThemeMode(getThemeMode());

// Push alerts only (public/sw.js); after load so it never competes with the first paint.
if (document.readyState === "complete") registerServiceWorker();
else window.addEventListener("load", registerServiceWorker, { once: true });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <TourProvider>
            <MotionProvider>
              <App />
            </MotionProvider>
          </TourProvider>
        </QueryClientProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
