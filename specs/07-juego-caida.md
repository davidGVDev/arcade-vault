# SPEC 07 — Juego Caída jugable en la plataforma

> **Estado:** Aprobado
> **Depende de:** SPEC 05 (juego Asteroids), SPEC 06 (tabla de juegos y leaderboard)
> **Fecha:** 2026-12-14
> **Objetivo:** Portar el juego de `references/started-games/03-tetris` a Next.js, hacerlo jugable en `/juegos/caida/jugar` y guardar sus puntuaciones.

---

## Por qué existe este spec

La entrada «CAÍDA» del catálogo usa hoy la simulación del reproductor. El juego de `references/started-games/03-tetris` es un puzle de piezas que caen, escrito en JavaScript puro, que encaja con esa entrada. Será el segundo juego real de Arcade Vault, así que también crea el registro de motores para no encadenar condiciones por `game.id`.

---

## Alcance

**Dentro:**

- La entrada `caida` de la tabla `games` pasa a `has_leaderboard = true`. Sus demás datos no cambian.
- Motor en `lib/caida/engine.ts` y componente `components/caida-game.tsx`, sin dependencias nuevas.
- Registro de motores en `components/game-registry.tsx`, con Asteroids migrado sin cambios de comportamiento.
- Tablero de 10×20 con las 7 piezas clásicas (I, O, T, S, Z, J, L), elegidas al azar con la misma probabilidad.
- Mecánicas del prototipo: rotación horaria con desplazamientos laterales (*wall kicks*), pieza fantasma, vista previa de la siguiente pieza, bajada suave y caída instantánea.
- Puntuación, niveles y velocidad del prototipo.
- Una sola vida: se pierde cuando una pieza nueva no cabe en el tablero, y ahí termina la partida.
- HUD de la plataforma con puntuación, vidas, líneas y nivel.
- Modal de fin de partida de la plataforma, con guardado de la puntuación en el leaderboard.
- Ranking en `/juegos/caida` y en `/salon`.
- PAUSA (botón y tecla `P`), FIN, «JUGAR DE NUEVO» y pausa automática al perder el foco.
- Controles de teclado: `←` `→` mover, `↓` bajar, `↑` o `X` rotar, `Espacio` caída instantánea.
- Aviso de que se necesita teclado en dispositivos táctiles.
- Canvas de 800×600 escalado a la pantalla CRT, con el tablero centrado y la siguiente pieza a un lado.
- La pantalla CRT de «CAÍDA» se limita a la altura de la ventana para que el tablero se vea entero.
- Piezas con la paleta neón de Arcade Vault.
- Ajustes de interfaz diseñados con la skill `/frontend-design`.

**Fuera de alcance (para specs futuros):**

- La pieza «tuerca» (3×3 con hueco) del prototipo.
- Guardar pieza (*hold*), cola de varias piezas y sorteo por bolsas.
- Sonido.
- El tema claro, el panel lateral y el overlay del prototipo.
- Controles táctiles y gamepad.
- Autenticación y medidas contra trampas.
- Cambiar los textos, la portada o las cifras de muestra (`best`, `plays`) de «CAÍDA».
- Tests automatizados.

---

## Modelo de datos

No cambia el esquema. Cambia una fila de `games`:

```sql
update public.games set has_leaderboard = true where id = 'caida';
```

Interfaz del motor:

```ts
// lib/caida/engine.ts
export type CaidaStats = {
  score: number;
  lives: number; // 1 al empezar, 0 al perder
  lines: number;
  level: number;
};

export interface CaidaCallbacks {
  onStats: (stats: CaidaStats) => void;
  onGameOver: (finalScore: number) => void;
}

export interface CaidaGame {
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

export function createCaidaGame(
  canvas: HTMLCanvasElement,
  callbacks: CaidaCallbacks,
): CaidaGame;
```

Registro de motores:

```ts
// components/game-registry.tsx
type GameStats = { score: number } & Record<string, number>;

interface GameCanvasProps {
  paused: boolean;
  onStats: (stats: GameStats) => void;
  onGameOver: (finalScore: number) => void;
}

interface GameDefinition {
  Canvas: ComponentType<GameCanvasProps>;
  initialStats: GameStats;
  /** Estadísticas del HUD además de la puntuación */
  hud: { key: string; label: string; format: "number" | "hearts" | "padded" }[];
  /** Aviso de teclado en dispositivos táctiles */
  controls: { keys: string[]; label: string }[];
}

export const GAME_REGISTRY: Record<string, GameDefinition>;
```

`AsteroidsStats` pasa de `interface` a `type` para ser asignable a `GameStats`.

Entrada de Caída en el registro:

| Campo | Valor |
| --- | --- |
| `initialStats` | `{ score: 0, lives: 1, lines: 0, level: 1 }` |
| `hud` | Vidas (`hearts`), Líneas (`number`), Nivel (`padded`) |
| `controls` | `←` `→` mover · `↑` `X` rotar · `↓` bajar · `Espacio` soltar |

Reglas del juego:

| Regla | Valor |
| --- | --- |
| Líneas limpiadas de golpe (1, 2, 3, 4) | 100, 300, 500, 800 × nivel |
| Bajada con `↓` | 1 punto por fila |
| Caída instantánea | 2 puntos por fila |
| Caída por gravedad | 0 puntos |
| Nivel | `floor(líneas / 10) + 1` |
| Intervalo de caída (ms) | `max(100, 1000 − (nivel − 1) × 90)` |

Convenciones:

- El canvas mide 800×600. El tablero ocupa 300×600 (bloques de 30 px) a partir de `x = 250`; la siguiente pieza se dibuja a su derecha, en una caja de 4×4 bloques con el rótulo «SIGUIENTE».
- El multiplicador de las líneas es el nivel anterior a limpiarlas.
- Colores: I `#00f5ff`, O `#f5ff00`, T `#aa00ff`, S `#00ff88`, Z `#ff006e`, J `#2d7dff`, L `#ff7700`. Los bloques se dibujan como en el prototipo (margen de 1 px y brillo superior) y la pieza fantasma con opacidad 0,2.
- El motor cumple el contrato de `lib/asteroids/engine.ts`: `setPaused`, `destroy`, `onStats` solo al cambiar y `onGameOver` una vez.
- Las teclas repiten al mantenerlas pulsadas, salvo `Espacio`: cada pulsación suelta una sola pieza.
- El motor no gestiona la tecla `P`: la pausa es de la plataforma. Ignora las pulsaciones con `Ctrl`, `Meta` o `Alt`.
- Al perder, el motor dibuja el tablero final, llama a `onStats` con `lives: 0` y después a `onGameOver`.
- El botón FIN abre el modal sin restar la vida.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de componentes de cliente y de Cache Components.

1. Crear `components/game-registry.tsx` y hacer que `components/game-player.tsx` lo use en lugar de `isAsteroids`, con Asteroids como única entrada. Verificar: `npm run build` y `npm run lint` pasan y Asteroids se juega, pausa, reinicia y guarda como antes.
2. Crear `lib/caida/engine.ts` portando la lógica, el dibujo y el bucle de `game.js`. Se eliminan el HUD, el overlay, el botón de reinicio, el cambio de tema y la tuerca. Verificar: `npm run build` y `npm run lint` pasan.
3. Crear `components/caida-game.tsx`. Verificar: `npm run build` pasa.
4. Añadir la entrada `caida` al registro. Verificar: se puede jugar una partida completa en `/juegos/caida/jugar` (todavía sin guardar).
5. Añadir los estilos `.caida-canvas` en `app/globals.css` y ajustar la rejilla y el panel de la siguiente pieza, usando `/frontend-design`. Verificar: el canvas llena la pantalla CRT sin deformarse y el aviso aparece al emular un móvil.
6. Escribir la migración en `supabase/migrations/` y aplicarla con `apply_migration`. Verificar: `/juegos/caida` muestra el ranking vacío y una partida se puede guardar.
7. Actualizar `CLAUDE.md` (estado del proyecto y sección «Juegos»). Verificar: `npm run build` y `npm run lint` pasan.

La migración va después del motor para que nunca se puedan guardar puntuaciones de la simulación.

---

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/juegos/caida` y `/juegos/caida/jugar` cargan.
- [ ] `←`, `→`, `↓`, `↑`, `X` y `Espacio` funcionan sin que la página haga scroll durante la partida.
- [ ] Mantener `Espacio` pulsado suelta una sola pieza.
- [ ] Solo aparecen las 7 piezas clásicas.
- [ ] Una pieza se puede rotar pegada a una pared si cabe desplazándola 1 o 2 columnas.
- [ ] La pieza fantasma muestra dónde caerá la pieza actual.
- [ ] La caja «SIGUIENTE» muestra la pieza que sale a continuación.
- [ ] En el nivel 1, limpiar 1, 2, 3 y 4 líneas suma 100, 300, 500 y 800 puntos.
- [ ] Bajar con `↓` suma 1 punto por fila y la caída con `Espacio`, 2 por fila.
- [ ] Al llegar a 10 líneas, el nivel pasa a 02 y las piezas caen cada 910 ms.
- [ ] El HUD muestra puntuación, vidas, líneas y nivel reales del motor.
- [ ] El HUD empieza con un corazón y, al perder, se queda sin ninguno.
- [ ] El canvas no dibuja puntuación, vidas, líneas, nivel ni GAME OVER propios.
- [ ] Cuando una pieza nueva no cabe, aparece el modal con la puntuación final igual a la del HUD.
- [ ] FIN abre el mismo modal y la partida queda congelada.
- [ ] «JUGAR DE NUEVO» reinicia HUD, canvas y estado del guardado.
- [ ] Guardar la puntuación crea una sola fila en `scores`, visible en `/juegos/caida` y en `/salon` sin recargar.
- [ ] Con 0 puntos no se ofrece guardar.
- [ ] `/salon` se abre en la pestaña «CAÍDA», que es el primer juego con ranking por `sort_order`.
- [ ] PAUSA y la tecla `P` congelan y reanudan el juego.
- [ ] Al cambiar de pestaña o ventana, el juego se pausa solo.
- [ ] Pulsar `Espacio` después de usar el botón PAUSA no vuelve a activar el botón.
- [ ] Al salir a otra ruta y volver, la partida empieza de cero, sin modal abierto y sin ir más rápido.
- [ ] En un dispositivo táctil emulado se ve el aviso de teclado.
- [ ] Asteroids y los juegos simulados funcionan como antes.
- [ ] `references/` no se modifica.
- [ ] En una ventana de escritorio de 1280×900, el tablero de «CAÍDA» se ve entero sin hacer scroll.

---

## Decisiones tomadas y descartadas

- **Sí:** sustituir la simulación de «CAÍDA», conservando id, título, textos, categoría, color, portada, cifras y orden. Decisión del usuario.
- **No:** renombrar a «TETRIS» (marca registrada) ni crear una fila nueva.
- **Sí:** solo las 7 piezas clásicas. Decisión del usuario.
- **Sí:** un solo canvas de 800×600 con el tablero centrado y la siguiente pieza a un lado. Decisión del usuario.
- **Sí:** mostrar una sola vida en el HUD. Decisión del usuario.
- **Sí:** `Espacio` sin repetición. Decisión del usuario; el resto de teclas repiten como en el prototipo.
- **Sí:** paleta neón de Arcade Vault. Decisión del usuario.
- **Sí:** ajustar la pantalla CRT a la altura de la ventana, solo en «CAÍDA». Decisión del usuario durante la implementación.
- **No:** *hold*, sonido ni otras mecánicas nuevas. Decisión del usuario.
- **Sí:** crear el registro de motores, como pide el contrato técnico de los juegos.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Con `cacheComponents: true`, la ruta conserva el estado de React mientras los efectos se desmontan: HUD o modal quedan desfasados. | Se reinician junto con la partida; hay un criterio específico. |
| El doble montaje de efectos en desarrollo duplica bucles o listeners. | `destroy` cancela el `requestAnimationFrame` y retira los listeners. |
| Las teclas del juego hacen scroll, activan botones o impiden escribir en el campo de nombre (`X`, `Espacio`). | `preventDefault` solo con la partida activa. |
| Migrar Asteroids al registro puede romper su HUD, pausa o guardado. | Es un paso propio y se verifica antes de añadir Caída. |
| El proyecto remoto de Supabase es único: con la migración aplicada y la rama sin fusionar, el código de `main` permitiría guardar puntuaciones simuladas de «CAÍDA». | Aplicar la migración al final, cerca del merge, y borrar desde el panel las filas de prueba. |
| En una tablet con teclado, el aviso táctil tapa las filas inferiores del tablero. | Riesgo aceptado: se mantiene el aviso común de la plataforma. |

---

## Qué **no** está en este spec

- Tuerca, *hold*, cola de piezas y sonido.
- Controles táctiles y gamepad.
- Autenticación y protección contra trampas.
- Otros juegos.

Cada uno de estos puntos, si se aborda, tendrá su propio spec.
