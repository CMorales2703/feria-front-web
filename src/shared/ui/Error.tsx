import { ApiError } from "../api/client";

export function MensajeError({ error }: { error: unknown }) {
  if (error == null) return null;
  return (
    <p className="error" role="alert">
      {error instanceof ApiError ? error.message : "No se pudo conectar con el servidor"}
    </p>
  );
}
