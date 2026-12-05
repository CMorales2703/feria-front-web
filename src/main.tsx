import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { router } from "./app/router";
import { AuthProvider } from "./features/auth/AuthProvider";
// Inter viaja dentro de la app (no depende de Google Fonts ni de la fuente del sistema).
import "@fontsource-variable/inter";
import "./styles.css";

const queryClient = new QueryClient({
  defaultOptions: {
    // Un 401 no se reintenta: la sesión venció y hay que volver a entrar.
    queries: { retry: (fallos, error) => (error as { status?: number }).status !== 401 && fallos < 2 },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
