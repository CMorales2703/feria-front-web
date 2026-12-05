// Cliente HTTP único para toda la app. Cada feature tiene su propio api.ts
// que usa esta función.
//
// Las rutas son relativas (/api/v1/...): el front y la API se ven como un solo
// sitio (en Cloudflare por el Service Binding, en local por el proxy de Vite).
// La sesión viaja en una cookie HttpOnly que el navegador manda solo; este
// código nunca la ve.

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

// Cuando la API responde 401 (sesión vencida o usuario desactivado), se avisa a
// AuthProvider con este evento para que mande a la pantalla de login.
export const EVENTO_SESION_VENCIDA = "feria:sesion-vencida";

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  if (res.status === 401 && path !== "/auth/login") {
    window.dispatchEvent(new Event(EVENTO_SESION_VENCIDA));
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      error?: { code: string; message: string };
    } | null;
    throw new ApiError(res.status, body?.error?.code ?? "http_error", body?.error?.message ?? res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const postJson = <T>(path: string, body?: unknown) =>
  apiFetch<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });

export const patchJson = <T>(path: string, body: unknown) =>
  apiFetch<T>(path, { method: "PATCH", body: JSON.stringify(body) });

export const putJson = <T>(path: string, body: unknown) =>
  apiFetch<T>(path, { method: "PUT", body: JSON.stringify(body) });

export const deleteJson = <T>(path: string) => apiFetch<T>(path, { method: "DELETE" });
