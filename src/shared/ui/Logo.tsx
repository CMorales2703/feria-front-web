import { useT } from "../i18n";

// Logo provisorio de Pewtun (la feria): un toldo de feria. Usa currentColor.
export function Logo({ className, titulo }: { className?: string; titulo?: string }) {
  const { t } = useT();
  return (
    <span className={`logo-texto ${className ?? ""}`} role="img" aria-label={titulo ?? t("app.nombre")}>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
        <path fill="currentColor" d="M4 10 8 4h16l4 6v2a4 4 0 0 1-6 3.4A4 4 0 0 1 16 15a4 4 0 0 1-6 .4A4 4 0 0 1 4 12zM6 17.5V28h20V17.5a6 6 0 0 1-4 .3V26H10v-8.2a6 6 0 0 1-4-.3z" />
      </svg>
      <span>{t("app.nombre")}</span>
    </span>
  );
}
