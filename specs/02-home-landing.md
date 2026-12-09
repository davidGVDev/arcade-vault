# SPEC 02 — Home (landing page) en `/` y biblioteca en `/games`

> **Estado:** Implementado
> **Depende de:** SPEC 01 (Nav, Footer, `GAMES`, `GameCard`, `Library`, `SessionProvider` y estilos base ya implementados)
> **Fecha:** 2026-12-08
> **Objetivo:** Implementar la landing page de `references/templates/home-about/home.jsx` en `/` con datos mock y mover la biblioteca actual a `/games`.

---

## Por qué existe este spec

Hoy `/` muestra la biblioteca. La plantilla `references/templates/home-about/` define un home de presentación (hero, ventajas, juegos, estadísticas, actividad, precios y CTA final) separado de la biblioteca. La pantalla «Acerca de» de esa misma plantilla **no** entra aquí y tendrá su propio spec.

---

## Alcance

**Dentro:**

- Nueva ruta `/` con el home: hero con siluetas flotantes, «¿POR QUÉ ARCADE VAULT?», «JUEGOS DISPONIBLES AHORA», estadísticas, «ACTIVIDAD EN VIVO», «PRECIOS» y CTA final, con los textos de `home.jsx`.
- Mover la biblioteca (`Library`) de `/` a `/games` (`app/games/page.tsx`), sin cambios funcionales.
- Actualizar todos los enlaces que hoy apuntan a `/` esperando la biblioteca: «VOLVER AL VAULT» (detalle), «SALIR» del reproductor y botón del Salón.
- Nav (desktop y panel móvil): añadir «Inicio» (`/`) y «Acerca de» **deshabilitado**; «Biblioteca» pasa a `/games`; el logo sigue yendo a `/`.
- Animación de aparición al hacer scroll (clase `.reveal` + `IntersectionObserver`) como componente de cliente.
- Portar a `app/globals.css` los estilos del home desde `references/templates/home-about/styles.css`: bloques `HOME PAGE`, `ACTIVITY` y `PRICING`.
- Datos mock del home tipados en `lib/home.ts`.
- Interfaz diseñada con la skill `/frontend-design` (regla del `CLAUDE.md`), respetando fielmente la plantilla.

**Fuera de alcance (para specs futuros):**

- La pantalla «Acerca de» y su ruta (el enlace del Nav queda deshabilitado, sin destino).
- Actividad y ranking reales: las cifras son mock estáticas; «hace 2 min» no se recalcula.
- Estadísticas reales (juegos, partidas, jugadores).
- Pasarela de pago o planes: «PRECIOS» es solo informativo.
- Preselección de la pestaña «CREAR CUENTA» en `/login` (el botón lleva a `/login` a secas).
- Cambios en `/juegos/[id]`, `/juegos/[id]/jugar`, `/login` y `/salon` más allá de los enlaces afectados.
- Redirecciones desde la antigua ubicación de la biblioteca (no hay URLs públicas que preservar).
- Tests automatizados e internacionalización.

---

## Modelo de datos

```ts
// lib/home.ts
import type { GameColor } from "@/lib/games";

export type FeatureIconKind = "GAMEPAD" | "FREE" | "TROPHY" | "ROCKET";

export interface Feature {
  icon: FeatureIconKind;
  title: string;        // "JUEGOS CLÁSICOS"
  desc: string;
  color: GameColor;     // clase CSS cyan | yellow | magenta | green
}

export interface HomeStat { n: string; u: string; s: string }          // "12+", "JUEGOS", "Y CONTANDO"

export interface RecentScore {
  player: string;       // "NEONFOX"
  game: string;         // nombre mostrado, p. ej. "Caída"
  score: number;
  ago: string;          // texto fijo: "hace 2 min"
  color: GameColor;
}

export interface TopPlayer { rank: number; player: string; score: number }

export interface FaqItem { q: string; a: string }

export const FEATURES: Feature[];            // 4 elementos
export const HOME_STATS: HomeStat[];         // 3 elementos
export const RECENT_SCORES: RecentScore[];   // 7 elementos
export const TOP_PLAYERS: TopPlayer[];       // 5 elementos
export const PRICING_PERKS: string[];        // 6 ventajas del plan
export const FAQ: FaqItem[];                 // 3 preguntas
```

Convenciones:

- Todos los valores y textos salen literalmente de `home.jsx`.
- Formato numérico con `toLocaleString("es-ES")`.
- Las cuatro ilustraciones SVG de `FeatureIcon` y las ocho siluetas de `FloatingSilhouettes` son componentes de servidor en `components/home/`.
- La sección «JUEGOS DISPONIBLES AHORA» usa `GAMES.slice(0, 6)` del SPEC 01; no se duplica ese dato.
- Rutas nuevas: `/` (home) y `/games` (biblioteca). Las rutas `/juegos/[id]` se mantienen.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer la guía relevante en `node_modules/next/dist/docs/` (App Router, `Link`, componentes de cliente, `cacheComponents`) y usar `/frontend-design` para la UI.

1. Crear `app/games/page.tsx` con `<Library />` (y sus metadatos actuales). Mantener temporalmente `app/page.tsx` como está. Verificar: `/games` y `/` muestran la biblioteca.
2. Actualizar enlaces a la biblioteca: `app/juegos/[id]/page.tsx`, `components/game-player.tsx` y `components/hall-of-fame.tsx` pasan de `/` a `/games`. Verificar: «VOLVER AL VAULT» y el resto llevan a `/games`.
3. Actualizar `components/nav.tsx`: «Inicio» (`/`), «Biblioteca» (`/games`), «Salón de la Fama» y «Acerca de» deshabilitado (`aria-disabled`, sin `href`, sin acción); `sectionOf` marca «Inicio» solo en `/` y «Biblioteca» en `/games` y `/juegos/*`. Mismo cambio en el panel móvil. Verificar: el activo es correcto en cada ruta.
4. Portar a `app/globals.css` los bloques `HOME PAGE`, `ACTIVITY` y `PRICING` de la plantilla (sin `ABOUT PAGE`). Verificar: `npm run build` pasa y no cambia ninguna otra pantalla.
5. Crear `lib/home.ts` con los datos mock tipados. Verificar: `npm run build` pasa.
6. Crear `components/home/floating-silhouettes.tsx` y `components/home/feature-icon.tsx` (servidor, SVG portados).
7. Crear `components/home/reveal.tsx` (cliente): contenedor que añade la clase `in` con `IntersectionObserver` (umbral 0.12, una sola vez) y respeta `prefers-reduced-motion`. Sin JavaScript el contenido no debe quedar oculto.
8. Crear `components/home/mini-card.tsx` (enlace a `/juegos/<id>`) y reemplazar `app/page.tsx` con el home completo, usando `Link` en lugar de `navigate`: «EXPLORAR JUEGOS», «VER TODOS LOS JUEGOS» e «INSERTAR MONEDA» → `/games`; «CREAR CUENTA» y «EMPEZAR GRATIS» → `/login`; «VER SALÓN» → `/salon`. Verificar: el home completo se ve y todos los enlaces navegan.
9. Pulir: metadatos de `/` y `/games`, revisión responsive a 375 px y 900 px, y `npm run lint` limpio.

---

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/` y `/games` cargan sin errores ni avisos de hidratación en la consola.
- [ ] `/games` muestra la biblioteca con 8 tarjetas, y el buscador y los chips siguen funcionando.
- [ ] `/` muestra las seis secciones del home en este orden: hero, «¿POR QUÉ ARCADE VAULT?», «JUEGOS DISPONIBLES AHORA», estadísticas, «ACTIVIDAD EN VIVO», «PRECIOS» y CTA final.
- [ ] El hero muestra las 8 siluetas flotantes y las tres líneas del título «EL ARCADE / CLÁSICO ESTÁ / DE VUELTA».
- [ ] «¿POR QUÉ ARCADE VAULT?» muestra 4 tarjetas con su icono y su color.
- [ ] «JUEGOS DISPONIBLES AHORA» muestra exactamente 6 mini-tarjetas; pulsar una navega a `/juegos/<id>`.
- [ ] «ACTIVIDAD EN VIVO» muestra 7 filas en «ÚLTIMAS PUNTUACIONES» y 5 en «TOP JUGADORES · HOY», con puntuaciones formateadas en `es-ES` (p. ej. `+184.220`).
- [ ] «PRECIOS» muestra el plan «JUGADOR VAULT» con 6 ventajas y 3 preguntas frecuentes.
- [ ] «EXPLORAR JUEGOS», «VER TODOS LOS JUEGOS →» e «INSERTAR MONEDA →» navegan a `/games`.
- [ ] «✦ CREAR CUENTA» y «EMPEZAR GRATIS →» navegan a `/login`; «VER SALÓN →» navega a `/salon`.
- [ ] Las secciones con `.reveal` se hacen visibles al entrar en pantalla; con `prefers-reduced-motion: reduce` aparecen sin animación.
- [ ] El Nav muestra «Inicio», «Biblioteca», «Salón de la Fama» y «Acerca de»; este último no es un enlace, tiene `aria-disabled="true"` y no navega.
- [ ] «Inicio» queda activo solo en `/`; «Biblioteca» queda activo en `/games` y en `/juegos/*`.
- [ ] El logo del Nav navega a `/`.
- [ ] «VOLVER AL VAULT» (detalle), «SALIR» del reproductor y el botón del Salón navegan a `/games`.
- [ ] A 375 px de ancho el home no tiene scroll horizontal y el panel móvil del Nav muestra los cuatro enlaces.
- [ ] El inicio y el cierre de sesión (SPEC 01) siguen funcionando y `/login` redirige a `/` tras entrar.

---

## Decisiones tomadas y descartadas

- **Sí:** home en `/` y biblioteca en `/games`. Decisión del usuario; replica la separación Inicio/Biblioteca de la plantilla y deja la raíz como carta de presentación.
- **No:** home en `/home` o sustituir la biblioteca. Una landing fuera de la raíz es poco habitual y eliminar la biblioteca rompe el SPEC 01.
- **Sí:** «Acerca de» visible pero deshabilitado en el Nav. Decisión del usuario; mantiene la fidelidad visual hasta que exista su spec.
- **No:** enlazar «Acerca de» a una ruta inexistente. Daría un 404.
- **Sí:** datos de actividad y estadísticas como mock estático en `lib/home.ts`. Decisión del usuario; coherente con el SPEC 01 (sin backend).
- **No:** derivar la actividad de `GAMES` o `seededScores`. Los nombres no coincidirían con la plantilla ni se justifica sin datos reales.
- **Sí:** sección «PRECIOS» y textos tal cual la plantilla. Decisión del usuario; el copy se puede ajustar luego sin tocar la estructura.
- **Sí:** el home se renderiza en el servidor; solo `Reveal` es componente de cliente. Minimiza JavaScript y respeta la convención del SPEC 01.
- **No:** replicar `useReveal` con `document.querySelectorAll`. Es un patrón del prototipo y choca con la hidratación de React.
- **Sí:** reutilizar `GAMES` y `MiniCard` basada en el `Link` de Next.js. Navegación real y prefetch.
- **Sí:** mantener las rutas `/juegos/[id]` aunque la biblioteca esté en `/games`. Cambiarlas está fuera de la petición.
- **No:** preseleccionar la pestaña «CREAR CUENTA» en `/login`. Exigiría parámetros de URL y cambios en `AuthForm`; va en otro spec si se quiere.
- **Sí:** estilos portados a `app/globals.css`, como en el SPEC 01. Sin reescribirlos en utilidades de Tailwind.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Enlaces a `/` que se olvidan al mover la biblioteca y llevan al home por error. | El paso 2 lista los archivos; verificar con una búsqueda de `href="/"` en `app/` y `components/`. |
| Los bloques CSS del home chocan con nombres de clase ya existentes en `globals.css` (`.hero-*`, `.section-*`, `.kicker`). | Comparar selectores antes de pegar y renombrar solo si hay colisión real; comprobar que biblioteca y detalle no cambian de aspecto. |
| `.reveal` deja el contenido en `opacity: 0` si falla el JavaScript o el observer. | `Reveal` aplica la clase solo tras montar; sin JS el contenido se ve. Revisar con `prefers-reduced-motion`. |
| `cacheComponents: true` en una página totalmente estática. | Leer la guía local de Cache Components antes del paso 8; el home no usa datos dinámicos. |
| Cambiar `sectionOf` rompe el estado activo del Nav en `/login` o `/salon`. | Criterios de aceptación específicos de estado activo por ruta. |

---

## Qué **no** está en este spec

- La pantalla «Acerca de».
- Actividad, ranking o estadísticas reales.
- Autenticación real o preselección de «CREAR CUENTA».
- Pasarela de pago o planes de precios reales.
- Cambios en los juegos, el reproductor o las puntuaciones.
- Tests automatizados e internacionalización.

Cada uno de estos puntos, si se aborda, tendrá su propio spec.
