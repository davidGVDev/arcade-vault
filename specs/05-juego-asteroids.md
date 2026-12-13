# SPEC 05 — Juego Asteroids jugable en la plataforma

> **Estado:** Implementado
> **Depende de:** SPEC 01 (catálogo, detalle, reproductor y estilos base)
> **Fecha:** 2026-12-12
> **Objetivo:** Portar el juego de `references/started-games/02-asteroids` a Next.js y hacerlo jugable en `/juegos/asteroids/jugar`, sustituyendo a la entrada «ROCAS», sin guardar ningún dato.

---

## Por qué existe este spec

El reproductor actual (`components/game-player.tsx`) es una simulación: la puntuación sube sola y no hay ningún juego. Este es el primer juego real de Arcade Vault. El código ya existe en JavaScript puro, así que el trabajo es adaptarlo a la plataforma (React, TypeScript, HUD y modal propios), no rediseñarlo.

---

## Alcance

**Dentro:**

- Renombrar la entrada `rocas` del catálogo a `asteroids` (título «ASTEROIDS»), y quitar de su descripción la mención a los OVNIs.
- Portar `game.js` a un motor en TypeScript (`lib/asteroids/engine.ts`), sin dependencias nuevas.
- Componente de cliente `components/asteroids-game.tsx` que monta el canvas y gestiona el ciclo de vida del motor.
- Jugabilidad idéntica a la original: físicas, puntos, niveles, 3 vidas, invencibilidad al reaparecer, partículas y power-up de disparo triple «3x».
- El HUD de la plataforma muestra la puntuación, las vidas y el nivel reales del motor.
- El modal «FIN DEL JUEGO» de la plataforma sustituye al GAME OVER del canvas. Para Asteroids no tiene campo de iniciales ni botón «GUARDAR PUNTUACIÓN».
- PAUSA (botón y tecla `P`), FIN, «JUGAR DE NUEVO» y pausa automática al perder el foco.
- Controles de teclado: `←` `→` rotar, `↑` propulsar, `Espacio` disparar.
- Aviso de que se necesita teclado en dispositivos táctiles.
- Canvas con resolución lógica de 800×600, escalado a la pantalla CRT (4:3).
- Ajustes de interfaz diseñados con la skill `/frontend-design` (regla del `CLAUDE.md`).

**Fuera de alcance (para specs futuros):**

- Guardar puntuaciones, ya sea en `localStorage` o en Supabase. La conexión con Supabase tendrá su propio spec.
- Ranking real en `/salon` y en el detalle del juego.
- Controles táctiles y gamepad.
- Sonido, OVNIs o cualquier mecánica que no esté en `game.js`.
- Cambiar los colores o el aspecto del juego original.
- Cambiar las etiquetas del detalle («TECLADO / TÁCTIL», etc.).
- Redirección desde `/juegos/rocas`.
- Hacer jugables los demás juegos: siguen con el reproductor simulado.
- Tests automatizados.

---

## Modelo de datos

No hay persistencia. Solo se definen la entrada del catálogo y la interfaz entre el motor y React.

```ts
// lib/games.ts — la entrada "rocas" pasa a:
{
  id: "asteroids",
  title: "ASTEROIDS",
  short: "Pulveriza asteroides en gravedad cero.",
  long: "Tu nave triangular flota en vacío absoluto. Dispara y rota para dividir rocas en fragmentos cada vez más pequeños.",
  cat: "SHOOTER",
  cover: "cover-rocas",
  color: "yellow",
  best: 41200,
  plays: "15.6K",
}
```

```ts
// lib/asteroids/engine.ts
export interface AsteroidsStats {
  score: number;
  lives: number;
  level: number;
}

export interface AsteroidsCallbacks {
  onStats: (stats: AsteroidsStats) => void;
  onGameOver: (finalScore: number) => void;
}

export interface AsteroidsGame {
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

export function createAsteroidsGame(
  canvas: HTMLCanvasElement,
  callbacks: AsteroidsCallbacks,
): AsteroidsGame;
```

```ts
// components/asteroids-game.tsx
export function AsteroidsGameCanvas(props: {
  paused: boolean;
  onStats: (stats: AsteroidsStats) => void;
  onGameOver: (finalScore: number) => void;
}): JSX.Element;
```

Convenciones:

- Todo el estado del juego vive dentro de `createAsteroidsGame`; no hay variables globales de módulo.
- El motor no accede a `window` al importarse, solo al crear una partida.
- `onStats` se llama al empezar y cuando cambia `score`, `lives` o `level`, nunca en cada fotograma.
- `onGameOver` se llama una sola vez por partida.
- «JUGAR DE NUEVO» crea una partida nueva remontando el canvas (cambio de `key`); el motor no expone `restart`.
- La clase CSS `cover-rocas` se conserva.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de componentes de cliente y `app/guides/preserving-ui-state.md` (Cache Components).

1. Actualizar la entrada en `lib/games.ts`. Verificar: `/juegos/asteroids` muestra «ASTEROIDS» y la biblioteca no muestra «ROCAS».
2. Crear `lib/asteroids/engine.ts` portando las clases, constantes, `update`, `draw` y bucle de `game.js`. Se eliminan el marcador de puntuación, nivel y vidas, el overlay GAME OVER y el reinicio con `Espacio`; se conserva en el canvas el temporizador «3x». Los listeners se registran al crear la partida y `destroy` los retira junto con el `requestAnimationFrame`. Verificar: `npm run build` y `npm run lint` pasan.
3. Crear `components/asteroids-game.tsx` con el canvas y un efecto que llama a `createAsteroidsGame`, propaga `paused` y llama a `destroy` al desmontar. Verificar: `npm run build` pasa.
4. Integrar en `components/game-player.tsx`: si `game.id === "asteroids"`, renderizar el canvas dentro de `.crt-screen` en lugar de `.game-arena`, desactivar la puntuación simulada y alimentar el HUD con `onStats`. `onGameOver` y el botón FIN abren el modal. Verificar: se puede jugar una partida completa.
5. En el mismo componente, ocultar en el modal de Asteroids el campo de iniciales y el botón de guardar, y hacer que «JUGAR DE NUEVO» remonte la partida. Verificar: tras reiniciar, el HUD muestra 0 puntos, 3 vidas y nivel 01.
6. Añadir la tecla `P` y la pausa automática en `blur` y `visibilitychange`. Al pausar se sueltan las teclas pulsadas y al reanudar no hay salto de tiempo. Reanudar es siempre manual. Verificar: al cambiar de pestaña y volver, el juego sigue en «EN PAUSA».
7. Añadir en `app/globals.css` los estilos del canvas y el aviso para dispositivos táctiles (`(hover: none) and (pointer: coarse)`), usando `/frontend-design`. Verificar: el canvas llena la pantalla CRT sin deformarse y el aviso aparece al emular un móvil.

---

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/juegos/asteroids` y `/juegos/asteroids/jugar` cargan; `/juegos/rocas` responde con la página de no encontrado.
- [ ] La descripción de Asteroids no menciona OVNIs.
- [ ] La nave rota, propulsa y dispara con `←`, `→`, `↑` y `Espacio`, sin que la página haga scroll durante la partida.
- [ ] Un asteroide grande suma 20, uno mediano 50 y uno pequeño 100, y el HUD lo refleja.
- [ ] Los asteroides grandes y medianos se parten en dos.
- [ ] Al destruir todos los asteroides, el HUD sube de nivel.
- [ ] Al chocar se pierde una vida en el HUD y la nave reaparece parpadeando.
- [ ] El power-up «3x» dispara tres balas durante 5 segundos y muestra su temporizador.
- [ ] El canvas no dibuja puntuación, nivel, vidas ni GAME OVER propios.
- [ ] Al perder la tercera vida aparece el modal con la puntuación final igual a la del HUD.
- [ ] FIN abre el mismo modal y la partida queda congelada.
- [ ] El modal de Asteroids no tiene campo de iniciales ni botón de guardar.
- [ ] Tras jugar, `localStorage` no contiene datos nuevos y no hay peticiones a Supabase.
- [ ] PAUSA y la tecla `P` congelan y reanudan el juego.
- [ ] Al cambiar de pestaña o ventana, el juego se pausa solo.
- [ ] Pulsar `Espacio` después de usar el botón PAUSA no vuelve a activar el botón.
- [ ] Al salir a otra ruta y volver, la partida empieza de cero, sin modal abierto y sin ir más rápido.
- [ ] En un dispositivo táctil emulado se ve el aviso de teclado.
- [ ] Los demás juegos conservan el reproductor simulado y su botón de guardar.
- [ ] `references/` no se modifica.

---

## Decisiones tomadas y descartadas

- **Sí:** renombrar «ROCAS» a «ASTEROIDS» con slug `asteroids`. Decisión del usuario.
- **No:** entrada nueva junto a «ROCAS». Habría dos juegos de asteroides.
- **Sí:** HUD y modal de la plataforma. Decisión del usuario; evita información duplicada.
- **No:** guardar puntuaciones, ni siquiera en `localStorage`. Decisión del usuario; Supabase irá en otro spec.
- **Sí:** solo teclado. Decisión del usuario.
- **Sí:** jugabilidad y aspecto tal cual. Decisión del usuario.
- **Sí:** pausa automática y tecla `P`. Decisión del usuario.
- **Sí:** conservar las cifras de muestra (`best`, `plays`) y el ranking simulado del detalle. Decisión del usuario.
- **Sí:** motor en TypeScript sin React, envuelto por un componente. El bucle no debe provocar renders en cada fotograma.
- **No:** cargar `game.js` como script o en un `iframe`. No permite conectar el HUD ni controlar el ciclo de vida.
- **No:** `lib/games/asteroids.ts`. Convivir con `lib/games.ts` haría ambiguo el import `@/lib/games`.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Con `cacheComponents: true`, la ruta puede conservar el estado de React al navegar mientras los efectos se desmontan y vuelven a montar: HUD o modal quedarían desfasados respecto a una partida nueva. | Al limpiar el efecto se reinicia también el estado de la partida en `GamePlayer`. Hay un criterio de aceptación específico. |
| El doble montaje de efectos en desarrollo crea dos bucles o listeners duplicados. | `destroy` cancela el `requestAnimationFrame` y retira todos los listeners. |
| `Espacio` y las flechas hacen scroll o activan el botón que tiene el foco. | `preventDefault` solo con la partida activa; los botones del reproductor pierden el foco tras usarlos. |
| La captura de teclas impide usar el teclado en el modal. | Con el juego pausado o terminado, el motor no llama a `preventDefault`. |
| El detalle sigue anunciando «TECLADO / TÁCTIL» y Asteroids no tiene controles táctiles. | El aviso en el reproductor lo aclara; la etiqueta se revisa en el spec de controles táctiles. |

---

## Qué **no** está en este spec

- Puntuaciones persistentes, Supabase y ranking real.
- Controles táctiles.
- Sonido y mecánicas nuevas.
- Otros juegos.

Cada uno de estos puntos, si se aborda, tendrá su propio spec.
