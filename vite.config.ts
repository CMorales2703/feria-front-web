import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { version } from "./package.json";

// En Cloudflare, el Worker del front pasa /api/* a la API (src/worker.ts).
// En desarrollo hace lo mismo el servidor de Vite con este proxy, así el
// navegador también ve un solo sitio (localhost:5173) y la cookie funciona igual.
//
// Fuera de Docker la API está en localhost:8787. Dentro de Docker el proxy corre
// en el contenedor del front, así que llega a la API por el nombre del servicio
// (compose.yaml define API_PROXY_TARGET=http://api:8787).
// (vite.config corre en Node; se declara `process` para no sumar @types/node a la app.)
declare const process: { env: Record<string, string | undefined> };
const apiTarget = process.env.API_PROXY_TARGET ?? "http://localhost:8787";

// Versión (de package.json) y commit que se ven en el perfil y en Novedades.
// GITHUB_SHA la pone GitHub Actions sola en cada job; en local queda "local".
const commit = (process.env.GITHUB_SHA ?? "local").slice(0, 7);

export default defineConfig({
  plugins: [react()],
  // `define` reemplaza esos nombres por el valor (como texto JSON) al compilar.
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __APP_COMMIT__: JSON.stringify(commit),
  },
  server: {
    // 0.0.0.0 para que funcione también dentro de Docker.
    host: true,
    port: 5173,
    proxy: {
      "/api": { target: apiTarget, changeOrigin: false },
    },
  },
  test: {
    environment: "jsdom",
  },
});
