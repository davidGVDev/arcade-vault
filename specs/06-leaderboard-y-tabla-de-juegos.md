# SPEC 06 — Tabla de juegos y leaderboard en Supabase

> **Estado:** Implementado
> **Depende de:** SPEC 01 (catálogo, detalle, salón y reproductor), SPEC 04 (clientes de Supabase), SPEC 05 (juego Asteroids)
> **Fecha:** 2026-12-13
> **Objetivo:** Mover el catálogo de juegos a Supabase y guardar las puntuaciones de Asteroids, sin autenticación, para que se vean en un leaderboard real.

---

## Por qué existe este spec

El catálogo está fijo en `lib/games.ts` y todos los rankings son inventados (`seededScores`). Con un juego real (SPEC 05) y Supabase integrado (SPEC 04), ya se puede jugar, guardar la puntuación y verla en el ranking. Esto sustituye la decisión del SPEC 05 de no guardar puntuaciones.

---

## Alcance

**Dentro:**

- Tablas `games` y `scores` en el proyecto remoto, con RLS.
- Migración aplicada con el MCP (`apply_migration`) y copia del SQL versionada en `supabase/migrations/`.
- Inserción en `games` de los 8 juegos actuales, con los mismos datos y el mismo orden.
- Biblioteca, detalle, reproductor, salón y vista previa de juegos de la landing leen el catálogo desde Supabase.
- Al terminar una partida de Asteroids, el modal pide un nombre (máximo 10 caracteres, prellenado con el de la sesión mock o `INVITADO`) y ofrece «GUARDAR PUNTUACIÓN».
- Guardado mediante una Server Action que valida los datos e inserta con la clave publicable.
- Ranking real en el detalle del juego (10 filas) y en el Salón de la Fama (podio y 12 filas).
- El ranking muestra todas las partidas: un mismo nombre puede ocupar varios puestos.
- Estado vacío cuando no hay puntuaciones.
- Mensaje de error cuando Supabase no responde o faltan las variables de entorno.
- Tipos de la base de datos generados con el MCP.
- Actualización de `CLAUDE.md`.
- Ajustes de interfaz diseñados con la skill `/frontend-design` (regla del `CLAUDE.md`).

**Fuera de alcance (para specs futuros):**

- Autenticación y asociación de puntuaciones a un usuario.
- Medidas contra trampas: verificación de la partida, límite de envíos o moderación de nombres.
- Guardar puntuaciones de los juegos con reproductor simulado.
- Datos reales en los bloques «Últimas puntuaciones» y «Top jugadores» de la landing (`lib/home.ts`).
- Calcular `best` y `plays` desde las puntuaciones: siguen siendo valores de muestra.
- Filas semilla en `scores`.
- Migrar las puntuaciones antiguas de `av_scores` (`localStorage`).
- Actualización del ranking en vivo (Realtime).
- Paginación del ranking.
- Panel para crear o editar juegos.
- Supabase CLI y entorno local con Docker.
- Tests automatizados.

---

## Modelo de datos

```sql
create table public.games (
  id              text primary key,          -- slug de la URL, p. ej. "asteroids"
  title           text not null,
  short           text not null,
  long            text not null,
  cat             text not null check (cat in ('ARCADE','PUZZLE','SHOOTER','VERSUS')),
  cover           text not null,             -- clase CSS existente
  color           text not null check (color in ('cyan','magenta','yellow','green')),
  best            integer not null,          -- valor de muestra
  plays           text not null,             -- valor de muestra, ya formateado
  has_leaderboard boolean not null default false,  -- true solo en "asteroids"
  sort_order      integer not null unique
);

create table public.scores (
  id         bigint generated always as identity primary key,
  game_id    text not null references public.games (id),
  name       text not null check (name = btrim(name) and char_length(name) between 1 and 10),
  score      integer not null check (score between 1 and 10000000),
  created_at timestamptz not null default now()
);

create index scores_ranking_idx on public.scores (game_id, score desc, created_at);
```

Permisos (RLS activada en las dos tablas, roles `anon` y `authenticated`):

| Tabla | Lectura | Inserción | Actualización y borrado |
| --- | --- | --- | --- |
| `games` | Sí | No | No |
| `scores` | Sí | Solo `game_id`, `name` y `score`, y solo si el juego tiene `has_leaderboard` | No |

La restricción de columnas se hace con `grant insert (game_id, name, score)`: nadie puede fijar `id` ni `created_at`.

Tipos e interfaces:

```ts
// lib/games.ts — se conservan los tipos y CATS; desaparece el array GAMES
export interface Game {
  // ...campos actuales
  hasLeaderboard: boolean;
}

// lib/scores.ts — sustituye a seededScores
export interface ScoreRow {
  id: number;
  rank: number;
  name: string;
  score: number;
  /** Formato "dd/mm/aaaa" */
  date: string;
}

export function normalizeName(raw: string): string; // trim, mayúsculas, 10 caracteres
export function validateScore(input: {
  gameId: string;
  name: string;
  score: number;
}): string | null; // mensaje de error, o null si es válido

// lib/queries.ts — solo servidor
type Result<T> = { ok: true; data: T } | { ok: false };

export function getGames(): Promise<Result<Game[]>>;            // ordenados por sort_order
export function getGame(id: string): Promise<Result<Game | null>>;
export function getTopScores(gameId: string, limit: number): Promise<Result<ScoreRow[]>>;

// app/juegos/[id]/jugar/actions.ts
export async function saveScore(input: {
  gameId: string;
  name: string;
  score: number;
}): Promise<{ ok: true } | { ok: false; error: string }>;
```

Convenciones:

- El ranking se ordena por `score` descendente; a igual puntuación va primero la más antigua. `rank` se calcula al leer.
- `lib/scores.ts` lo comparten cliente y servidor, como `lib/contact.ts`.
- La fecha se formatea en el servidor, con zona horaria UTC.
- `lib/queries.ts` llama a `await connection()` antes del `try`, para que la consulta ocurra en la petición y no en el build.
- Las lecturas no se cachean.

Estados del ranking:

| Situación | Texto |
| --- | --- |
| Juego con ranking y sin puntuaciones | «SÉ EL PRIMERO EN PUNTUAR» |
| Juego sin ranking | «RANKING PRÓXIMAMENTE» |
| Error de lectura | «NO SE PUDO CARGAR. INTÉNTALO MÁS TARDE» |

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de Server Actions, `connection()`, `revalidatePath`, `generateStaticParams`, `generateMetadata` y Cache Components. Consultar la guía vigente de RLS de Supabase (`search_docs`).

1. Escribir el SQL (tablas, índice, permisos, políticas y los 8 juegos) en `supabase/migrations/` y aplicarlo con `apply_migration`. Verificar: `list_tables` muestra `games` (8 filas) y `scores` (0 filas), y `get_advisors` no reporta avisos de seguridad sobre ellas.
2. Generar `lib/supabase/database.types.ts` y tipar los dos clientes. Verificar: `npx tsc --noEmit` pasa.
3. Crear `lib/queries.ts` y añadir `hasLeaderboard` a `Game` (también en el array `GAMES`, que aún se conserva). Verificar: `npm run build` pasa.
4. Pasar el catálogo a Supabase en biblioteca, salón y landing: las páginas de servidor consultan y pasan los juegos como props a `Library` y `HallOfFame`, dentro de `<Suspense>`. Verificar: las tres pantallas muestran los mismos juegos que antes.
5. Pasar el catálogo a Supabase en el detalle y el reproductor, quitar `generateStaticParams` y borrar `GAMES`. Verificar: `npm run build` pasa y `/juegos/no-existe` muestra la página de no encontrado.
6. Añadir la validación a `lib/scores.ts`, crear la Server Action `saveScore` (valida, inserta y llama a `revalidatePath` para el detalle y `/salon`). Verificar: `npm run build` y `npm run lint` pasan.
7. Adaptar el modal de `components/game-player.tsx`: campo y botón solo si `game.hasLeaderboard` y la puntuación es mayor que 0, con estados «GUARDANDO…», guardado y error con reintento. Eliminar el guardado en `av_scores`. «JUGAR DE NUEVO» reinicia el estado del guardado. Verificar: una partida guardada aparece en la tabla `scores`.
8. Sustituir `seededScores` por `getTopScores` en el detalle y el salón, quitar la fila «TU MEJOR MARCA» y abrir el salón en la pestaña del primer juego con ranking. Borrar `seededScores`. Verificar: la puntuación guardada se ve en las dos pantallas.
9. Añadir los estados vacío y de error, también en el podio con menos de tres filas (huecos con «---»), usando `/frontend-design`. Verificar: con URL de Supabase errónea se ven los mensajes de error.
10. Actualizar `CLAUDE.md` (estado del proyecto, arquitectura, juegos y `supabase/migrations/`). Verificar: `npm run build` y `npm run lint` pasan.

---

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] Sin las variables de Supabase, `npm run build` sigue terminando sin errores.
- [ ] El proyecto remoto tiene `games` con 8 filas y `scores`, ambas con RLS activada.
- [ ] El SQL de la migración está versionado en `supabase/migrations/`.
- [ ] Con la clave publicable, insertar en `games`, o actualizar o borrar en `scores`, falla.
- [ ] Con la clave publicable, insertar una puntuación de `caida`, de 0 puntos, con un nombre de 11 caracteres o fijando `created_at`, falla.
- [ ] Cambiar el título de un juego en la tabla se refleja en la biblioteca al recargar, sin volver a compilar.
- [ ] La biblioteca, sus filtros y la búsqueda funcionan como antes.
- [ ] Al terminar Asteroids con más de 0 puntos, el modal muestra el campo de nombre y «GUARDAR PUNTUACIÓN».
- [ ] El campo aparece prellenado con el nombre de la sesión mock, o `INVITADO`.
- [ ] Con 0 puntos o el nombre vacío no se guarda nada.
- [ ] Una partida guardada produce una sola fila, aunque se pulse el botón varias veces.
- [ ] La puntuación guardada aparece en `/juegos/asteroids` y en `/salon` al navegar, sin recargar.
- [ ] Si falla el guardado, el modal muestra el error y permite reintentar sin perder la puntuación.
- [ ] Guardar dos veces con el mismo nombre en partidas distintas produce dos puestos.
- [ ] El ranking del detalle muestra como máximo 10 filas y el del salón 12, de mayor a menor.
- [ ] Los juegos sin ranking no ofrecen guardar y muestran «RANKING PRÓXIMAMENTE».
- [ ] Sin puntuaciones, el ranking de Asteroids muestra «SÉ EL PRIMERO EN PUNTUAR».
- [ ] Si Supabase no responde, las pantallas muestran el mensaje de error y la navegación sigue funcionando.
- [ ] El salón ya no muestra «TU MEJOR MARCA».
- [ ] No quedan referencias a `GAMES`, `seededScores` ni `av_scores`.
- [ ] Asteroids se juega, pausa y reinicia como en el SPEC 05.
- [ ] No se añade ninguna clave secreta ni `service_role`.

---

## Decisiones tomadas y descartadas

- **Sí:** la tabla `games` es la fuente del catálogo. Decisión del usuario.
- **No:** tabla solo como clave foránea, con el catálogo en el código. Duplica los datos.
- **No:** `lib/games.ts` como respaldo ante fallos. Decisión del usuario; serían dos fuentes.
- **Sí:** solo Asteroids guarda puntuaciones. Decisión del usuario; la simulación llenaría el ranking de datos sin mérito.
- **Sí:** columna `has_leaderboard`. Permite aplicar esa regla en la base de datos y activar juegos futuros sin cambiar la interfaz del ranking.
- **Sí:** ranking en el detalle y el salón; la landing conserva sus datos de muestra. Decisión del usuario.
- **Sí:** `best` y `plays` pasan a la tabla con sus valores actuales. Decisión del usuario.
- **Sí:** pedir el nombre al terminar. Decisión del usuario.
- **No:** guardado automático.
- **Sí:** todas las partidas en el ranking. Decisión del usuario; sin autenticación no se distingue a las personas.
- **Sí:** Server Action con RLS. Decisión del usuario.
- **No:** clave secreta en el servidor, ni inserción directa desde el navegador.
- **Sí:** estado vacío, sin puntuaciones semilla. Decisión del usuario.
- **Sí:** quitar «TU MEJOR MARCA» hasta que haya autenticación. Decisión del usuario.
- **Sí:** MCP más SQL versionado, sin CLI. Decisión del usuario.
- **Sí:** mensaje de error cuando falla Supabase. Decisión del usuario.
- **Sí:** lecturas sin caché. El volumen es pequeño y el ranking debe estar al día.
- **Sí:** tope de 10.000.000 puntos. Descarta valores absurdos sin limitar una partida real.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Sin autenticación, cualquiera puede enviar puntuaciones falsas o nombres ofensivos, incluso llamando a Supabase con la clave publicable. | Riesgo aceptado. Las restricciones limitan el formato; las filas se borran desde el panel de Supabase. |
| Envíos masivos que llenen la tabla. | Sin límite de envíos en este spec; se revisa junto con la autenticación. |
| Sin Supabase no se puede abrir ningún juego, porque el catálogo viene de la base de datos. | Riesgo aceptado: se muestra el mensaje de error. |
| Con `cacheComponents: true`, una consulta fuera de `<Suspense>` o ejecutada en el build rompe la compilación. | `connection()` antes de consultar y `<Suspense>` en cada lectura; criterio de build sin variables. |
| Cache Components conserva el estado de las rutas: el modal podría quedar en «guardado» en una partida nueva. | El estado del guardado se reinicia junto con la partida. |
| La caché del router puede mostrar un ranking anterior tras guardar. | `revalidatePath` en la Server Action; criterio de aceptación específico. |

---

## Qué **no** está en este spec

- Autenticación.
- Protección contra trampas.
- Puntuaciones de otros juegos.
- Datos reales en la landing y cifras calculadas.

Cada uno de estos puntos, si se aborda, tendrá su propio spec.
