# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Arcade Vault: plataforma para jugar online y competir por puntos. La interfaz está en español. Estado actual:

- Todas las pantallas están implementadas; la mayoría de los datos son mock.
- Asteroids es el único juego real. El resto de juegos del catálogo usa una simulación en el reproductor.
- La sesión es mock (`localStorage`). Supabase está integrado, pero sin tablas ni autenticación, y ninguna pantalla lo usa todavía.
- El formulario de contacto de `/about` envía correos reales con Resend.

## Flujo de trabajo (Spec Driven Design)

- Los specs viven en `specs/NN-slug.md`. `/spec` los redacta y `/spec-impl` implementa uno aprobado; ambos los invoca el usuario.
- `specs/.spec-config.yml`: `AutoCreateBranch: true` (crea la rama `spec-NN-slug`) y `AutoCommitSteps: false` (no hacer commits automáticos).
- Los PR van contra `main`.
- Antes de cambiar una funcionalidad, lee su spec: la sección «Fuera de alcance» explica qué falta a propósito.

## Comandos

- `npm run dev` — servidor de desarrollo (Next.js con Turbopack)
- `npm run build` / `npm run start` — build y servidor de producción
- `npm run lint` — ESLint (v10, flat config en `eslint.config.mjs`)
- `npx tsc --noEmit` — comprobación de tipos (`PageProps` y `LayoutProps` son tipos generados por `next dev`/`build`; ejecuta antes `npx next typegen` en un clon limpio)
- No hay framework de tests configurado.

## Arquitectura

### Rutas (`app/`)

| Ruta | Contenido |
| --- | --- |
| `/` | Landing page (datos en `lib/home.ts`) |
| `/games` | Biblioteca con buscador y filtro por categoría |
| `/juegos/[id]` | Detalle del juego y ranking mock |
| `/juegos/[id]/jugar` | Reproductor |
| `/login` | Acceso mock |
| `/salon` | Salón de la Fama (ranking mock) |
| `/about` | Acerca de y contacto (Server Action en `app/about/actions.ts`) |

### Código

- `components/`: componentes de UI. Los propios de una pantalla van en subcarpetas (`home/`, `about/`).
- `lib/games.ts`: catálogo `GAMES` y `CATS`; `lib/scores.ts`: ranking mock determinista (`seededScores`).
- `lib/contact.ts`: validación compartida entre cliente y servidor.
- `lib/supabase/`: `client.ts` (componentes de cliente), `server.ts` (Server Components, Server Actions y Route Handlers) y `env.ts`. El cliente de servidor lee cookies, así que el componente que lo use debe ir dentro de `<Suspense>`.
- `components/session-provider.tsx`: sesión mock (`useSession`), guardada en `av_user`. El reproductor escribe puntuaciones en `av_scores`, que nadie lee aún.

### Juegos

- `lib/<juego>/engine.ts`: motor en TypeScript sobre canvas, sin React. Expone `setPaused` y `destroy`, y notifica con `onStats` y `onGameOver`.
- `components/<juego>-game.tsx`: monta el canvas y gestiona el ciclo de vida del motor.
- `components/game-player.tsx`: HUD, pausa y modal de fin de partida. Elige motor real o simulación según `game.id`.
- Cache Components oculta las rutas sin desmontarlas y ejecuta la limpieza de los efectos: el motor y el estado del reproductor deben reiniciarse juntos.
- Asteroids no guarda puntuaciones (decisión del SPEC 05).

## Referencias (`references/`)

Material de origen para portar, no es parte de la app:

- `templates/`: prototipo visual (React con CDN) del que se portan las pantallas.
- `started-games/`: juegos en JavaScript puro (Asteroids, Tetris, Arkanoid). Sus `CLAUDE.md` y skills propias se refieren solo a esos prototipos.

## Next.js: versión con cambios incompatibles

Next.js 16.5.1 + React 19.3. Según `AGENTS.md`, las APIs y convenciones pueden diferir de lo que conoces: **lee la guía relevante en `node_modules/next/dist/docs/`** (`app/`, `architecture/`, `index.md`, `llms.txt`) antes de escribir código y respeta los avisos de deprecación.

## Configuración relevante (`next.config.ts`)

- `cacheComponents: true` y `partialPrefetching: true`: el modelo de caché/renderizado de Cache Components está activo; consulta los docs antes de usar fetch/datos dinámicos en rutas.
- `experimental.agentFeedback: true`: `next dev` reescribe el bloque de feedback en `AGENTS.md`; mantén ese archivo versionado junto con tus cambios.
- Tailwind CSS 4 se integra vía regla de Turbopack (`@tailwindcss/turbopack` para `*.css`), no con PostCSS.

## Estilos

- Todo entra por `app/globals.css`: `@import "tailwindcss"`, tokens en `@theme inline` (`av-*`, `font-pixel`) y el tema Arcade Vault con clases propias (`btn`, `chip`, `pixel`, `neon-cyan`...).
- Reutiliza esas clases y variables antes de crear otras nuevas.
- Fuentes cargadas con `next/font/google` en `app/layout.tsx`: Press Start 2P, JetBrains Mono y Courier Prime.

## Entorno

- Variables en `.env.local`, documentadas en `.env.example`. Las de Resend son solo de servidor; las `NEXT_PUBLIC_SUPABASE_*` llegan al navegador. Nunca uses la clave `service_role` en el cliente.
- `.mcp.json` configura el servidor MCP de Supabase del proyecto remoto.

## Convenciones

- Alias de imports: `@/*` apunta a la raíz del proyecto.
- TypeScript en modo `strict`.
- Comentarios y textos de la interfaz en español.

## Skills

Usa siempre `/frontend-design` para diseñar la interfaz de usuario.
