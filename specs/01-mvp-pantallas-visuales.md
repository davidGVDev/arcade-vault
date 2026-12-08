# SPEC 01 — MVP visual de Arcade Vault (todas las pantallas)

> **Estado:** Implementado
> **Depende de:** ninguna (parte del esqueleto de Create Next App con estilos ya portados a `app/globals.css`)
> **Fecha:** 2026-12-08
> **Objetivo:** Implementar en Next.js las cinco pantallas de `references/templates/` (biblioteca, detalle, reproductor, acceso y Salón de la Fama) con datos mock, sin ningún juego real.

---

## Por qué existe este spec

`references/templates/` contiene un prototipo en React con CDN, router casero por hash y datos en memoria. Este spec lo traslada a la app Next.js 16 (App Router) conservando el aspecto exacto, pero con rutas reales y componentes tipados. Los juegos y el backend se harán en specs posteriores.

---

## Alcance

**Dentro:**

- Rutas App Router: `/` (biblioteca), `/juegos/[id]` (detalle), `/juegos/[id]/jugar` (reproductor), `/login` (acceso) y `/salon` (Salón de la Fama).
- Layout global con `Nav` (desktop + panel móvil con hamburguesa) y footer, tal como en `nav.jsx` y `app.jsx`.
- Biblioteca con hero, buscador por nombre, chips de categoría, tarjetas con efecto tilt y estado vacío «NO HAY RESULTADOS».
- Detalle con portada, etiquetas, descripción, estadísticas, botones y ranking lateral (datos mock deterministas).
- Reproductor con HUD, pausa, marco CRT con arena decorativa estática, puntuación simulada (como en la plantilla) y modal de «FIN DEL JUEGO» con guardado de puntuación.
- Acceso con pestañas «Iniciar sesión» / «Crear cuenta», botón de invitado y botones sociales sin función.
- Salón de la Fama con pestañas por juego, podio, tabla y fila «TU MEJOR MARCA» cuando hay usuario.
- Sesión mock: `av_user` en `localStorage`, expuesta por un Context de cliente (`user`, `login`, `logout`).
- Guardado de puntuaciones del modal en `localStorage` (`av_scores`), solo escritura.
- Datos mock tipados en `lib/` (`GAMES`, `CATS`, `seededScores`).
- Interfaz diseñada con la skill `/frontend-design` (regla del `CLAUDE.md`), respetando los tokens y clases ya presentes en `app/globals.css`.

**Fuera de alcance (para specs futuros):**

- Cualquier juego real (lógica, canvas, input de teclado o táctil dentro de la arena).
- Backend, base de datos, autenticación real, OAuth con Google/GitHub, validación de credenciales.
- Mostrar en el Salón o en el detalle las puntuaciones guardadas en `av_scores`.
- Contador de créditos funcional (se mantiene el texto fijo «CRÉDITOS · 03»).
- Tests automatizados (el proyecto no tiene framework de tests).
- Internacionalización; la interfaz queda solo en español.

---

## Modelo de datos

```ts
// lib/games.ts
export type GameColor = "cyan" | "magenta" | "yellow" | "green";
export type GameCategory = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";

export interface Game {
  id: string;            // slug de la URL, p. ej. "bloque-buster"
  title: string;
  short: string;         // descripción corta de la tarjeta
  long: string;          // descripción del detalle
  cat: GameCategory;
  cover: string;         // clase CSS existente: "cover-bricks", "cover-tetro", ...
  color: GameColor;
  best: number;
  plays: string;         // ya formateado: "12.4K"
}

export const CATS = ["TODOS", "ARCADE", "PUZZLE", "SHOOTER", "VERSUS"] as const;
export const GAMES: Game[]; // los 8 juegos de references/templates/data.jsx

// lib/scores.ts
export interface ScoreRow { rank: number; name: string; score: number; date: string } // date: "dd/mm/2026"
export function seededScores(seed: number, count?: number): ScoreRow[]; // determinista, mismo algoritmo que la plantilla

// components/session-provider.tsx
export interface SessionUser { name: string } // MAYÚSCULAS, máx. 10 caracteres

// localStorage
// "av_user"   -> SessionUser | ausente
// "av_scores" -> Array<{ game: string; score: number; name: string; at: number }>
```

Convenciones:

- Formato numérico con `toLocaleString("es-ES")`.
- Las semillas de `seededScores` son las de la plantilla: detalle `id.length * 17 + 3` (10 filas), Salón `id.length * 23 + 7` (12 filas).
- Un `id` de juego inexistente responde con `notFound()`.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer la guía relevante en `node_modules/next/dist/docs/` (App Router, params, `cacheComponents`) y usar `/frontend-design` para la UI.

1. Crear `lib/games.ts` y `lib/scores.ts` portando `data.jsx` a TypeScript. Verificar: `npm run build` pasa.
2. Crear `components/session-provider.tsx` (Context de cliente con `av_user`; lee `localStorage` tras montar para evitar errores de hidratación) y envolver `app/layout.tsx` con él.
3. Crear `components/nav.tsx` (cliente, `usePathname`, panel móvil) y `components/footer.tsx`; montarlos en `app/layout.tsx`. Verificar: el Nav se ve en `/` y marca «Biblioteca» activo.
4. Crear `components/game-card.tsx` y `components/library.tsx` (cliente: filtros y estado vacío); reemplazar el contenido de `app/page.tsx`. Verificar: buscar y filtrar funciona.
5. Crear `app/juegos/[id]/page.tsx` (servidor, con `generateStaticParams`, `notFound()` y ranking mock). Las tarjetas y «JUGAR» enlazan aquí.
6. Crear `components/game-player.tsx` y `app/juegos/[id]/jugar/page.tsx`: HUD, pausa, arena decorativa, puntuación simulada, modal de fin y guardado en `av_scores`.
7. Crear `components/auth-form.tsx` y `app/login/page.tsx`: pestañas, `login()` y redirección a `/`, botón invitado, Nav con nombre y cierre de sesión.
8. Crear `components/hall-of-fame.tsx` y `app/salon/page.tsx`: pestañas por juego, podio, tabla y fila «TU MEJOR MARCA».
9. Pulir: metadatos por página (`generateMetadata` en el detalle), revisión responsive a 375 px y 900 px, y `npm run lint` limpio.

---

## Criterios de aceptación

- [x] `npm run build` y `npm run lint` terminan sin errores.
- [x] Las rutas `/`, `/juegos/caida`, `/juegos/caida/jugar`, `/login` y `/salon` cargan sin errores en la consola del navegador.
- [x] `/juegos/no-existe` y `/juegos/no-existe/jugar` muestran la página 404.
- [x] La biblioteca muestra 8 tarjetas; el chip «PUZZLE» deja solo «CAÍDA».
- [x] Escribir «zzz» en el buscador muestra «NO HAY RESULTADOS».
- [x] Pulsar una tarjeta o su botón «JUGAR» navega a `/juegos/<id>`.
- [x] El detalle muestra título, descripción, tres estadísticas y 10 filas de ranking; «JUGAR AHORA» va a `/juegos/<id>/jugar` y «VOLVER AL VAULT» a `/`.
- [x] En el reproductor la puntuación aumenta sola; «PAUSA» la detiene y muestra «EN PAUSA»; «REANUDAR» la retoma.
- [x] «FIN» abre el modal con la puntuación final; «GUARDAR PUNTUACIÓN» muestra «PUNTUACIÓN GUARDADA_» y añade una entrada a `av_scores` en `localStorage`.
- [x] «JUGAR DE NUEVO» reinicia puntuación, vidas y nivel; «SALIR» vuelve al detalle.
- [x] En `/login`, entrar con el usuario «px_kai» redirige a `/` y el Nav muestra «PX_KAI ▾»; recargar la página conserva la sesión.
- [x] «JUGAR COMO INVITADO» redirige a `/` sin sesión; el Nav muestra «Iniciar Sesión».
- [x] Pulsar el nombre de usuario en el Nav cierra la sesión y elimina `av_user`.
- [x] La pestaña «CREAR CUENTA» muestra el campo de correo; «INICIAR SESIÓN» lo oculta.
- [x] En `/salon` cambiar de pestaña actualiza podio y tabla (12 filas); con sesión aparece «▸ TU MEJOR MARCA EN <JUEGO>», sin sesión no.
- [x] A 375 px de ancho el Nav muestra la hamburguesa y el panel lateral abre y cierra con el fondo oscuro.
- [x] Ninguna pantalla genera avisos de hidratación en la consola.

---

## Decisiones tomadas y descartadas

- **Sí:** rutas reales del App Router. URLs compartibles y aprovechan Next.js.
- **No:** replicar el router por hash de la plantilla. Es un artefacto del prototipo sin servidor.
- **Sí:** sesión mock en `localStorage` con Context de cliente. Mantiene el comportamiento visual del Nav sin backend.
- **No:** autenticación real. Va en un spec propio junto con la base de datos.
- **Sí:** reproductor con HUD, pausa y modal funcionales sobre una arena decorativa. Permite probar todos los estados de UI antes de existir los juegos.
- **No:** marcador «Próximamente». Ocultaría estados de interfaz que sí hay que diseñar.
- **Sí:** datos mock tipados en `lib/` y `seededScores` determinista. Ranking estable entre renders y compatible con Server Components.
- **Sí:** guardar en `av_scores` sin mostrarlo todavía. Deja el contrato de datos listo para el spec de puntuaciones reales.
- **Sí:** componentes de servidor por defecto; `"use client"` solo donde hay estado, efectos o `localStorage` (Nav, biblioteca, reproductor, acceso, Salón, provider).
- **Sí:** reutilizar las clases de `app/globals.css` ya portadas. Evita duplicar estilos.
- **No:** reescribir estilos con utilidades de Tailwind. Se pierde fidelidad con la plantilla sin beneficio.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| `cacheComponents: true` exige que el acceso a datos dinámicos (`params`) esté en `Suspense` o se resuelva en build. | Usar `generateStaticParams` con los 8 ids y leer la guía en `node_modules/next/dist/docs/` antes del paso 5. |
| Hidratación: `localStorage` y `Math.random` no existen/difieren en el servidor. | Leer `av_user` en un efecto tras montar; la puntuación simulada solo corre en efectos de cliente. |
| `LayoutProps<"/">` y `params` pueden diferir de lo conocido en Next 16.5. | Seguir los tipos generados y la documentación local, no la memoria. |
| Modo privado o `localStorage` bloqueado. | Envolver lecturas y escrituras en `try/catch`, como la plantilla; la app funciona sin persistencia. |

---

## Qué **no** está en este spec

- Ningún juego jugable (Bloque Buster, Caída, etc.).
- Backend, base de datos o autenticación real.
- Puntuaciones reales o mostrar las guardadas en `av_scores`.
- Créditos funcionales, OAuth con Google/GitHub, tests automatizados e internacionalización.

Cada uno de estos puntos, si se aborda, tendrá su propio spec.
