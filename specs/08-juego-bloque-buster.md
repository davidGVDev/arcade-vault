# SPEC 08 — Juego Bloque Buster jugable en la plataforma

> **Estado:** Aprobado
> **Depende de:** SPEC 05 (juego Asteroids), SPEC 06 (tabla de juegos y leaderboard), SPEC 07 (registro de motores)
> **Fecha:** 2026-12-14
> **Objetivo:** Portar el juego de `references/started-games/04-arkanoid` a Next.js, hacerlo jugable en `/juegos/bloque-buster/jugar` y guardar sus puntuaciones.

---

## Por qué existe este spec

La entrada «BLOQUE BUSTER» del catálogo usa hoy la simulación del reproductor. El juego de `references/started-games/04-arkanoid` es un rompebloques en JavaScript puro, con cinco niveles, que encaja con esa entrada. Será el tercer juego real de Arcade Vault y el primero que carga imágenes.

---

## Alcance

**Dentro:**

- La entrada `bloque-buster` de la tabla `games` pasa a `has_leaderboard = true`. Sus demás datos no cambian.
- Motor en `lib/bloque-buster/` y componente `components/bloque-buster-game.tsx`, sin dependencias nuevas.
- Entrada `bloque-buster` en `components/game-registry.tsx`.
- Los 5 niveles del prototipo, con sus patrones, colores y velocidades.
- Físicas del prototipo, sin cambios de comportamiento: rebote de ángulo fijo, un bloque por fotograma y saque automático.
- 3 vidas y 10 puntos por bloque. La puntuación se acumula entre niveles.
- La partida termina al perder la tercera vida o al limpiar el nivel 5.
- Sprites originales de paleta, pelota, bloques y explosiones, con crédito a su autor (Petraheim).
- HUD de la plataforma con puntuación, vidas y nivel.
- Modal de fin de partida de la plataforma, con guardado de la puntuación en el leaderboard.
- Ranking en `/juegos/bloque-buster` y en `/salon`.
- PAUSA (botón y tecla `P`), FIN, «JUGAR DE NUEVO» y pausa automática al perder el foco.
- Controles: ratón y `←` `→`.
- Aviso de que se necesita teclado en dispositivos táctiles.
- Canvas de 800×600 escalado a la pantalla CRT, limitada a la altura de la ventana para que la paleta se vea sin hacer scroll.
- Ajustes de interfaz diseñados con la skill `/frontend-design`.

**Fuera de alcance (para specs futuros):**

- Sonido (`ball-bounce.mp3` y `break-sound.mp3` del prototipo).
- El selector de nivel de la pausa.
- Cambios en las físicas: ángulo según el punto de impacto, rebote lateral en bloques y saque manual.
- La tecla `Escape` para pausar.
- El HUD y los overlays de pausa, victoria y GAME OVER del prototipo.
- Power-ups y niveles nuevos.
- Controles táctiles y gamepad.
- Autenticación y medidas contra trampas.
- Cambiar los textos, la portada o las cifras de muestra (`best`, `plays`) de «BLOQUE BUSTER».
- Tests automatizados.

---

## Modelo de datos

No cambia el esquema. Cambia una fila de `games`:

```sql
update public.games set has_leaderboard = true where id = 'bloque-buster';
```

Interfaz del motor:

```ts
// lib/bloque-buster/engine.ts
export type BloqueBusterStats = {
  score: number;
  lives: number; // 3 al empezar, 0 al perder
  level: number; // de 1 a 5
};

export interface BloqueBusterCallbacks {
  onStats: (stats: BloqueBusterStats) => void;
  onGameOver: (finalScore: number) => void;
}

export interface BloqueBusterGame {
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

export function createBloqueBusterGame(
  canvas: HTMLCanvasElement,
  callbacks: BloqueBusterCallbacks,
): BloqueBusterGame;
```

Archivos:

| Archivo | Contenido |
| --- | --- |
| `lib/bloque-buster/levels.ts` | Los 5 niveles de `levels.js` |
| `lib/bloque-buster/sprites.ts` | Coordenadas del spritesheet, de `assets/spritesheet.js` |
| `lib/bloque-buster/engine.ts` | Estado, físicas, dibujo y bucle |
| `public/games/bloque-buster/spritesheet.png` | Copia de `assets/spritesheet-breakout.png` |
| `public/games/bloque-buster/CREDITS.md` | Crédito a Petraheim |

Entrada en el registro:

| Campo | Valor |
| --- | --- |
| `initialStats` | `{ score: 0, lives: 3, level: 1 }` |
| `hud` | Vidas (`hearts`), Nivel (`padded`) |
| `controls` | `←` `→` mover |

Geometría y físicas (píxeles del canvas y segundos):

| Elemento | Valor |
| --- | --- |
| Paleta | 81×14, `y = 560`, centrada al empezar |
| Velocidad de la paleta con teclado | 400 px/s |
| Ratón | El centro de la paleta sigue al puntero sobre el canvas, sin salirse |
| Pelota | 16×16, sale de encima de la paleta hacia arriba y a la derecha |
| Velocidad de la pelota | `(200, −300) × multiplicador del nivel` |
| Bloques | 64×24, rejilla de 10×6 desde `(80, 80)` |

Niveles:

| Nivel | Patrón | Bloques | Multiplicador |
| --- | --- | --- | --- |
| 1 | Parrilla completa | 60 | 1,00 |
| 2 | Pirámide | 40 | 1,10 |
| 3 | Tablero de ajedrez | 30 | 1,21 |
| 4 | Filas con huecos | 39 | 1,33 |
| 5 | Marco y cruz | 39 | 1,46 |

Son 208 bloques: la puntuación máxima de una partida es 2.080.

Convenciones:

- El motor cumple el contrato de `lib/asteroids/engine.ts`: `setPaused`, `destroy`, `onStats` solo al cambiar y `onGameOver` una vez.
- `dt` tiene un máximo de 0,05 s.
- Al limpiar un nivel se carga el siguiente al instante: la paleta no se mueve, la pelota vuelve encima de ella y las explosiones pendientes se descartan.
- Al perder una vida con vidas restantes, la pelota sale de nuevo de inmediato desde la paleta.
- Las explosiones tienen 4 fotogramas y duran 150 ms.
- El motor no gestiona las teclas `P` ni `Escape`.
- `preventDefault` solo sobre `←` y `→`, y solo con la partida activa.
- Con la partida pausada o terminada, el ratón no mueve la paleta.
- El spritesheet se carga al crear la partida y el bucle arranca cuando está listo. Si `destroy` llega antes, el bucle no arranca.
- Al terminar, el motor dibuja la última escena sin texto, llama a `onStats` y después a `onGameOver`. Al perder, con `lives: 0`; al ganar, con las vidas que queden.
- El botón FIN abre el modal sin restar vidas.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de componentes de cliente y de Cache Components.

1. Copiar el spritesheet a `public/games/bloque-buster/`, añadir `CREDITS.md` y crear `lib/bloque-buster/levels.ts` y `sprites.ts`. Verificar: `npm run build` y `npm run lint` pasan.
2. Crear `lib/bloque-buster/engine.ts` portando `game.js`. Se eliminan el HUD, los overlays, el selector de nivel, la pausa propia y el sonido. Verificar: `npm run build` y `npm run lint` pasan.
3. Crear `components/bloque-buster-game.tsx`. Verificar: `npm run build` pasa.
4. Añadir la entrada `bloque-buster` al registro. Verificar: se puede jugar una partida completa en `/juegos/bloque-buster/jugar` (todavía sin guardar).
5. Añadir en `app/globals.css` la clase `.bloque-buster-canvas` y el límite de altura de la pantalla CRT, usando `/frontend-design`. Verificar: el canvas llena la pantalla sin deformarse, la paleta se ve sin scroll y el aviso aparece al emular un móvil.
6. Escribir la migración en `supabase/migrations/` y aplicarla con `apply_migration`. Verificar: `/juegos/bloque-buster` muestra el ranking vacío y una partida se puede guardar.
7. Actualizar `CLAUDE.md` (estado del proyecto, sección «Juegos» y crédito de los sprites). Verificar: `npm run build` y `npm run lint` pasan.

La migración va después del motor para que nunca se puedan guardar puntuaciones de la simulación.

---

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/juegos/bloque-buster` y `/juegos/bloque-buster/jugar` cargan.
- [ ] La paleta, la pelota, los bloques y las explosiones se dibujan con los sprites del prototipo.
- [ ] La paleta se mueve con `←`, `→` y con el ratón, sin salirse del canvas y sin que la página haga scroll.
- [ ] La pelota sale sola al empezar y después de perder una vida.
- [ ] La pelota rebota en las paredes izquierda, derecha y superior, y en la paleta.
- [ ] Romper un bloque suma 10 puntos y muestra la explosión de su color.
- [ ] El nivel 1 tiene 60 bloques; los niveles 2 a 5 muestran los patrones de la tabla.
- [ ] Al limpiar un nivel se carga el siguiente, la puntuación se conserva y la pelota va más rápida.
- [ ] Al limpiar el nivel 5 aparece el modal con 2.080 puntos.
- [ ] Al perder la tercera vida aparece el modal con la puntuación final igual a la del HUD.
- [ ] El HUD empieza con tres corazones y nivel 01, y muestra los valores reales del motor.
- [ ] El canvas no dibuja puntuación, vidas, nivel, pausa, victoria ni GAME OVER propios.
- [ ] FIN abre el mismo modal y la partida queda congelada.
- [ ] «JUGAR DE NUEVO» reinicia HUD, canvas y estado del guardado.
- [ ] Guardar la puntuación crea una sola fila en `scores`, visible en `/juegos/bloque-buster` y en `/salon` sin recargar.
- [ ] Con 0 puntos no se ofrece guardar.
- [ ] `/salon` se abre en la pestaña «BLOQUE BUSTER», que pasa a ser el primer juego con ranking por `sort_order`.
- [ ] PAUSA y la tecla `P` congelan y reanudan el juego.
- [ ] Al cambiar de pestaña o ventana, el juego se pausa solo.
- [ ] Al salir a otra ruta y volver, la partida empieza de cero, sin modal abierto y sin ir más rápido.
- [ ] En un dispositivo táctil emulado se ve el aviso de teclado.
- [ ] En una ventana de escritorio de 1280×900, la paleta se ve sin hacer scroll.
- [ ] Asteroids, Caída y los juegos simulados funcionan como antes.
- [ ] `references/` no se modifica.

---

## Decisiones tomadas y descartadas

- **Sí:** sustituir la simulación de «BLOQUE BUSTER», conservando id, título, textos, categoría, color, portada, cifras y orden. Decisión del usuario.
- **No:** llamarlo «ARKANOID» (marca registrada) ni crear una fila nueva.
- **Sí:** ratón, flechas y saque automático, como el prototipo. Decisión del usuario.
- **Sí:** físicas fieles al prototipo, con rebote de ángulo fijo. Decisión del usuario.
- **Sí:** la partida termina al limpiar el nivel 5. **No:** repetir niveles. Decisión del usuario.
- **Sí:** sprites originales. **No:** redibujar en neón con canvas. Decisión del usuario.
- **No:** sonido. Decisión del usuario.
- **No:** selector de nivel. Decisión del usuario.
- **Sí:** limitar la pantalla CRT a la altura de la ventana, como en «CAÍDA». Decisión del usuario.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Con `cacheComponents: true`, la ruta conserva el estado de React mientras los efectos se desmontan: HUD o modal quedan desfasados. | Se reinician junto con la partida; hay un criterio específico. |
| El doble montaje de efectos en desarrollo duplica bucles o listeners, o una imagen que carga tarde arranca un bucle huérfano. | `destroy` cancela el `requestAnimationFrame`, retira los listeners y anula la carga de la imagen. |
| El spritesheet no carga y la pantalla queda en negro. | Se registra el error en consola, como en el prototipo. |
| Con el ángulo fijo no se puede apuntar: los últimos bloques de un nivel pueden tardar mucho o no alcanzarse. | Riesgo aceptado por fidelidad. FIN permite cerrar la partida y guardar la puntuación. |
| Todas las partidas ganadas puntúan 2.080: el ranking las ordena por antigüedad. | Riesgo aceptado. |
| La tarjeta del juego muestra un `best` de muestra (28.450) inalcanzable. | Riesgo aceptado: las cifras de muestra no cambian. |
| El repositorio no incluye la licencia de los sprites; la imagen solo dice «Credits Appreciated». | Crédito en `CREDITS.md` y `CLAUDE.md`. |
| El proyecto remoto de Supabase es único: con la migración aplicada y la rama sin fusionar, el código de `main` permitiría guardar puntuaciones simuladas. | Aplicar la migración al final, cerca del merge, y borrar desde el panel las filas de prueba. |

---

## Qué **no** está en este spec

- Sonido, selector de nivel, cambios de físicas y contenido nuevo.
- Controles táctiles y gamepad.
- Autenticación y protección contra trampas.
- Otros juegos.

Cada uno de estos puntos, si se aborda, tendrá su propio spec.
