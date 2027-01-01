# MyPhotos — Cliente (React + Vite)

Cliente web de MyPhotos construido con React 19, Vite, Tailwind CSS 4, React Router y Axios.
Se comunica con el backend Express (`server/`, repositorio `MY-Photos-Backend`) y puede funcionar
contra la API real o en modo dummy con datos locales.

## Puesta en marcha

```bash
npm install
cp .env.example .env   # en Windows PowerShell: Copy-Item .env.example .env
npm run dev
```

Asegúrate de tener el backend arrancado (por defecto en `http://localhost:3000`; en `GET /` responde `Server is Live`).

## Variables de entorno

Todas deben definirse en `.env` con prefijo `VITE_` (Vite las incrusta en el bundle en tiempo de build/arranque).
**Tras modificar `.env`, reinicia `npm run dev`** (o vuelve a ejecutar `npm run build`). Consulta `.env.example` para el detalle completo.

| Variable | Descripción | Ejemplo |
| --- | --- | --- |
| `VITE_BASE_URL` | **Origen del servidor** (sin `/api` ni barra final). Axios (`src/config/api.js`) llama a `${VITE_BASE_URL}` + rutas `/api/...`. | `http://localhost:3000` |
| `VITE_USE_DUMMY_DATA` | `"true"` = fuerza modo dummy local; `"false"` = fuerza API real; vacío = automático (real si hay `VITE_IMAGEKIT_URL_ENDPOINT`, dummy si no). | `false` |
| `VITE_IMAGEKIT_URL_ENDPOINT` | Endpoint público de ImageKit para `<Image>`/`<Video>` de `@imagekit/react` cuando `isImageKitEnabled` es true. Si falta en modo real, se usan `<img>`/`<video>` nativos con las URLs del servidor. | `https://ik.imagekit.io/tu_imagekit_id` |

Notas de autenticación y peticiones:

- `src/config/api.js` adjunta automáticamente `Authorization: Bearer <token>` leyendo el JWT de `sessionStorage` o `localStorage` (según `rememberMe`).
- Ante un `401` en rutas protegidas se emite el evento global `auth:unauthorized` y `AuthProvider` cierra la sesión limpiando estado y storages.
- El backend monta sus rutas bajo `/api/auth`, `/api/media` y `/api/albums` (sin prefijo adicional de versión).

## Scripts

- `npm run dev`: servidor de desarrollo de Vite con HMR.
- `npm run build`: build de producción en `dist/`.
- `npm run preview`: sirve localmente el build de producción.
- `npm run lint`: ejecuta ESLint sobre el proyecto.

## Stack (referencia)

- React 19 + Vite (`@vitejs/plugin-react`)
- React Router 7
- Tailwind CSS 4 (`@tailwindcss/vite`)
- Axios, `react-hot-toast`, `react-loader-spinner`, `lucide-react`, `@imagekit/react`
