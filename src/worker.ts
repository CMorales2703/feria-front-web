// Script del Worker del front. Corre en Cloudflare, no en el navegador.
//
// - /api/*  → se lo pasa tal cual al Worker de la API (Service Binding).
// - el resto → los archivos de dist/ (la app de React).
//
// Gracias a esto, para el navegador el front y la API están en el mismo sitio
// (feria-web...), y la cookie de sesión puede ser HttpOnly + SameSite=Strict.
// Ver docs/03-service-bindings-y-login.md

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      // Mismo método, headers (incluida la cookie) y cuerpo. La respuesta de la
      // API vuelve sin tocar, con su Set-Cookie.
      return env.API.fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
