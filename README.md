# feria-front-web

Front web de **Feria Comunitaria** (React + Vite + React Router + TanStack Query),
publicado como Worker de Cloudflare que reenvía `/api/*` a `feria-api` por
Service Binding: para el navegador es un solo sitio y la cookie de sesión puede
ser `HttpOnly` + `SameSite=Strict`. Mismo esquema que Pachakuti.

```sh
npm ci
npm run dev       # http://localhost:5173 (necesita feria-api en :8787)
npm test
```

O con Docker, con los dos repos en carpetas hermanas: `docker compose up`.

## Publicar dev (primera vez)

Después de publicar la API de dev:

```sh
npm run deploy:dev     # https://feria-web-dev.<tu-subdominio>.workers.dev
```

Con `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` cargados en los secrets
del repo, cada merge a `dev` lo publica solo.

## Seguridad en el front

- Rutas protegidas por sesión (`RequireAuth`) y por permiso (`RequirePermiso`):
  escribir una URL a mano sin permiso muestra "Sin acceso".
- El menú se arma con los permisos que devuelve `/auth/me`. Es solo comodidad:
  la API vuelve a verificar todo.
- El front nunca ve el token (cookie HttpOnly) ni recibe datos que el usuario
  no pueda ver: la API los filtra antes.
- CSP estricta y demás headers en `public/_headers` (sin scripts inline: el
  tema claro/oscuro se aplica desde `public/tema.js`).
