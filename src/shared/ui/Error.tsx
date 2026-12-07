import { mensajeDeError, useT } from "../i18n";

export function MensajeError({ error }: { error: unknown }) {
  const { t } = useT();
  if (error == null) return null;
  return (
    <p className="error" role="alert">
      {mensajeDeError(t, error)}
    </p>
  );
}
