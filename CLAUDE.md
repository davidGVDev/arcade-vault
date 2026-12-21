# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Arcade Vault: plataforma para jugar online y competir por puntos. La interfaz está en español. Estado actual:

- Todas las pantallas están implementadas. El catálogo de juegos y las puntuaciones están en Supabase; el resto de datos (landing, `best` y `plays`) son de muestra.
- Asteroids, Caída, Bloque Buster, Serpentina y Ranaria son los juegos reales. Serpentina y Ranaria no se portan de ningún prototipo: sus reglas están en `specs/09-juego-serpentina.md` y `specs/game-jam/ranaria/01-frogger-core.md`.
- En `main` el catálogo solo debe tener juegos implementados y funcionales: los demás se borraron a propósito del proyecto remoto (las migraciones aún los insertan en una base nueva). El reproductor conserva la simulación para juegos sin motor.
- La sesión es mock (`localStorage`). No hay autenticación: las puntuaciones se guardan con un nombre libre.
- Sin Supabase (caído o sin variables) no se puede abrir ningún juego: las pantallas muestran un mensaje de error.
- El formulario de contacto de `/about` envía correos reales con Resend.

## Flujo de trabajo (Spec Driven Design)

- Los specs viven en `specs/NN-slug.md`. `/spec` los redacta y `/spec-impl` implementa uno aprobado; ambos los invoca el usuario.
- Para un juego real nuevo (portado de `references/started-games/` o propio) con leaderboard, el spec lo redacta `/game`, que también invoca el usuario.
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
| `/juegos/[id]` | Detalle del juego y ranking (10 mejores) |
| `/juegos/[id]/jugar` | Reproductor (Server Action `saveScore` en `jugar/actions.ts`) |
| `/login` | Acceso mock |
| `/salon` | Salón de la Fama (podio y 12 mejores por juego) |
| `/about` | Acerca de y contacto (Server Action en `app/about/actions.ts`) |

### Código

- `components/`: componentes de UI. Los propios de una pantalla van en subcarpetas (`home/`, `about/`).
- `lib/games.ts`: tipos del catálogo y `CATS`. Los juegos están en la tabla `games`.
- `lib/queries.ts` (solo servidor): `getGames`, `getGame` y `getTopScores`. Devuelven `{ ok: false }` si la lectura falla. Sin caché: el componente que las use va dentro de `<Suspense>`.
- `lib/scores.ts`: tipo `ScoreRow` y validación de puntuaciones, compartidos entre cliente y servidor.
- `components/catalog-status.tsx` y `components/ranking-status.tsx`: estados de carga, vacío y error.
- `lib/contact.ts`: validación compartida entre cliente y servidor.
- `lib/supabase/`: `client.ts` (componentes de cliente), `server.ts` (Server Components, Server Actions y Route Handlers), `env.ts` y `database.types.ts` (generado con el MCP; regenéralo tras cambiar el esquema). El cliente de servidor lee cookies, así que el componente que lo use debe ir dentro de `<Suspense>`.
- `components/session-provider.tsx`: sesión mock (`useSession`), guardada en `av_user`.

### Base de datos (`supabase/migrations/`)

- `games` (catálogo, ordenado por `sort_order`) y `scores`, ambas con RLS. La clave publicable solo puede leerlas e insertar `game_id`, `name` y `score` en juegos con `has_leaderboard`.
- Los cambios de esquema se aplican con el MCP (`apply_migration`) y el SQL se versiona en `supabase/migrations/` con la versión que registra el proyecto remoto. No se usa Supabase CLI.
- Las puntuaciones no deseadas se borran desde el panel de Supabase.

### Juegos

- `lib/<juego>/engine.ts`: motor en TypeScript sobre canvas, sin React. Expone `setPaused`, `setSkin` y `destroy`, y notifica con `onStats` y `onGameOver`.
- `components/<juego>-game.tsx`: monta el canvas y gestiona el ciclo de vida del motor.
- `components/game-registry.tsx`: registro de motores por `game.id` (canvas, estadísticas iniciales, HUD, controles y `hasSkins`). Un juego real nuevo se añade aquí.
- `components/game-player.tsx`: HUD, pausa, selector de skin y modal de fin de partida. Usa el motor del registro o, si el juego no está, la simulación.
- Skins: todo juego real tiene al menos **clásico** (por defecto, los colores originales), **neón** y **retro**. `lib/skins.ts` define `SkinId`, `SKINS`, `DEFAULT_SKIN` y las utilidades de contraste WCAG; cada juego tiene `lib/<juego>/skins.ts` con `Record<SkinId, <Juego>Palette>` (si falta una skin, `tsc` falla) y el motor no tiene colores sueltos. El motor recibe la skin al crearse y `setSkin` la cambia sin reiniciar la partida. La elección se guarda por juego en `localStorage` (`av_skin_<gameId>`, hook `components/use-game-skin.ts`). Hoy solo Asteroids tiene skins; Caída, Bloque Buster, Serpentina y Ranaria tienen `hasSkins: false` y no muestran el selector.
- Criterios de las skins (medidos con `contrastRatio`): fondo con luminancia ≤ 0,05; elementos jugables ≥ 3:1 y texto del canvas ≥ 4,5:1 contra el fondo; rejilla y decoración ≤ 1,6:1. Los juegos con sprites no llevan imágenes nuevas: la skin aplica filtros de canvas.
- Cada canvas necesita su clase en `app/globals.css`. Los de Caída, Bloque Buster y Serpentina limitan además la pantalla CRT a la altura de la ventana. El de Ranaria también, y da a la pantalla la proporción 8:7 de su canvas. En Bloque Buster y Ranaria el aviso de teclado va arriba para no tapar la paleta ni la salida.
- Ranaria no usa imágenes y dibuja puntuación, nivel, vidas y tiempo también dentro del canvas; su tablero y sus carriles están en `lib/ranaria/lanes.ts`.
- Los recursos de un juego van en `public/games/<juego>/`. Los sprites de Bloque Buster son de Petraheim y deben conservar el crédito (`public/games/bloque-buster/CREDITS.md`). Las frutas de Serpentina vienen del Snake de Google y no tienen licencia (`public/games/serpentina/CREDITS.md`).
- Cache Components oculta las rutas sin desmontarlas y ejecuta la limpieza de los efectos: el motor y el estado del reproductor deben reiniciarse juntos.
- El modal ofrece guardar la puntuación solo si el juego tiene `has_leaderboard` (hoy, Asteroids, Caída, Bloque Buster, Serpentina y Ranaria) y hay más de 0 puntos. El motor no sabe nada de Supabase.

## Referencias (`references/`)

Material de origen para portar, no es parte de la app:

- `templates/`: prototipo visual (React con CDN) del que se portan las pantallas.
- `started-games/`: juegos en JavaScript puro (Asteroids, Tetris, Arkanoid). Sus `CLAUDE.md` y skills propias se refieren solo a esos prototipos.
- `source-assets/`: imágenes de partida de juegos sin prototipo (las frutas de Serpentina; los nombres de su `sprites.js` no corresponden a las imágenes, el atlas corregido está en `lib/serpentina/sprites.ts`).

## Next.js: versión con cambios incompatibles

Next.js 16.5.1 + React 19.3. Según `AGENTS.md`, las APIs y convenciones pueden diferir de lo que conoces: **lee la guía relevante en `node_modules/next/dist/docs/`** (`app/`, `architecture/`, `index.md`, `llms.txt`) antes de escribir código y respeta los avisos de deprecación.

## Configuración relevante (`next.config.ts`)

- `cacheComponents: true` y `partialPrefetching: true`: el modelo de caché/renderizado de Cache Components está activo; consulta los docs antes de usar fetch/datos dinámicos en rutas. En rutas dinámicas sin `generateStaticParams`, leer la URL (`usePathname`) exige `<Suspense>` (ver `components/nav.tsx`).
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
