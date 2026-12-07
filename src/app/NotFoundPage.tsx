import { Link } from "react-router";
import { useT } from "../shared/i18n";

export function NotFoundPage() {
  const { t } = useT();
  return (
    <section>
      <h1>{t("noEncontrada.titulo")}</h1>
      <Link to="/">{t("noEncontrada.volver")}</Link>
    </section>
  );
}
