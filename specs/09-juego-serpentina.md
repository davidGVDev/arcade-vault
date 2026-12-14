# SPEC 09 — Juego Serpentina jugable en la plataforma

> **Estado:** Implementado
> **Depende de:** SPEC 05 (juego Asteroids), SPEC 06 (tabla de juegos y leaderboard), SPEC 07 (registro de motores)
> **Fecha:** 2026-12-14
> **Objetivo:** Crear desde cero el juego de la serpiente con las frutas de `references/source-assets/snake-assets`, hacerlo jugable en `/juegos/serpentina/jugar` y guardar sus puntuaciones.

---

## Por qué existe este spec

El catálogo tuvo una entrada simulada «SERPENTINA» que se borró porque no tenía juego. Ahora vuelve con un motor propio. Es el primer juego de Arcade Vault que no se porta de `references/started-games/`: no hay prototipo, así que las reglas quedan definidas aquí. Los únicos recursos de partida son las imágenes de las frutas (`fruits.png`) y su atlas (`sprites.js`).

---

## Alcance

**Dentro:**

- Entrada `serpentina` en la tabla `games` con `has_leaderboard = true`, con los datos de la entrada original y la descripción adaptada a las frutas.
- Motor en `lib/serpentina/` y componente `components/serpentina-game.tsx`, sin dependencias nuevas.
- Entrada `serpentina` en `components/game-registry.tsx`.
- Tablero de 20×15 casillas de 40 px.
- El borde del tablero y el propio cuerpo matan.
- Una fruta en el tablero cada vez, elegida al azar entre 22 sprites. La fruta es solo estética.
- Cada fruta suma 10 × nivel y alarga la serpiente en un segmento.
- Nivel nuevo cada 5 frutas, con más velocidad.
- La serpiente espera la primera pulsación de dirección para moverse.
- Serpiente neón verde dibujada en el canvas, sobre una rejilla oscura tenue.
- HUD de la plataforma con puntuación, frutas y nivel. Sin vidas.
- Modal de fin de partida de la plataforma, con guardado de la puntuación en el leaderboard.
- Ranking en `/juegos/serpentina` y en `/salon`.
- PAUSA (botón y tecla `P`), FIN, «JUGAR DE NUEVO» y pausa automática al perder el foco.
- Controles de teclado: flechas y `W` `A` `S` `D`.
- Aviso de que se necesita teclado en dispositivos táctiles.
- Canvas de 800×600 escalado a la pantalla CRT, limitada a la altura de la ventana para que el tablero se vea entero.
- Frutas en pixel art de `fruits.png`, con la procedencia anotada.
- Ajustes de interfaz diseñados con la skill `/frontend-design`.

**Fuera de alcance (para specs futuros):**

- Sonido.
- Controles táctiles y gamepad.
- Obstáculos, fruta de bonus, power-ups y valores distintos según la fruta.
- Atravesar los bordes, selector de velocidad y otros tamaños de tablero.
- Las filas lisa y fotográfica de `fruits.png`.
- Autenticación y medidas contra trampas.
- Cambiar la portada (`cover-snake`) o las cifras de muestra (`best`, `plays`).
- Tests automatizados.

---

## Modelo de datos

No cambia el esquema. Se añade una fila a `games`:

```sql
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, has_leaderboard, sort_order)
values
  ('serpentina', 'SERPENTINA',
   'Crece sin morder tu propia cola.',
   'Una serpiente de luz recorre la grilla buscando fruta fresca. Cada bocado la alarga y la hace más veloz. Un movimiento en falso y se devora a sí misma.',
   'ARCADE', 'cover-snake', 'green', 7820, '9.1K', true, 3)
on conflict (id) do update
  set long = excluded.long, has_leaderboard = excluded.has_leaderboard;
```

El `on conflict` es necesario porque en una base nueva la primera migración ya inserta `serpentina`.

Interfaz del motor:

```ts
// lib/serpentina/engine.ts
export type SerpentinaStats = {
  score: number;
  fruits: number; // frutas comidas en la partida
  level: number;
};

export interface SerpentinaCallbacks {
  onStats: (stats: SerpentinaStats) => void;
  onGameOver: (finalScore: number) => void;
}

export interface SerpentinaGame {
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

export function createSerpentinaGame(
  canvas: HTMLCanvasElement,
  callbacks: SerpentinaCallbacks,
): SerpentinaGame;
```

Archivos:

| Archivo | Contenido |
| --- | --- |
| `lib/serpentina/sprites.ts` | Atlas de las 22 frutas, con los nombres corregidos |
| `lib/serpentina/engine.ts` | Estado, reglas, dibujo y bucle |
| `public/games/serpentina/fruits.png` | Copia de `fruits.png` |
| `public/games/serpentina/CREDITS.md` | Procedencia de las imágenes |

Entrada en el registro:

| Campo | Valor |
| --- | --- |
| `initialStats` | `{ score: 0, fruits: 0, level: 1 }` |
| `hud` | Frutas (`number`), Nivel (`padded`) |
| `controls` | `←` `↑` `↓` `→` mover · `W` `A` `S` `D` mover |

Atlas de frutas. Las posiciones horizontales de `sprites.js` son correctas, pero sus nombres no corresponden a las imágenes. Todas las frutas usan `y = 136` y `h = 160`:

| Fruta | `x` | `w` | Fruta | `x` | `w` |
| --- | --- | --- | --- | --- | --- |
| manzana | 34 | 110 | brócoli | 1906 | 150 |
| plátano | 186 | 150 | sandía | 2068 | 170 |
| piña | 378 | 110 | pimiento | 2250 | 140 |
| uva | 540 | 130 | kiwi | 2432 | 130 |
| calabaza | 712 | 130 | limón | 2604 | 130 |
| nabo | 894 | 110 | naranja | 2786 | 110 |
| berenjena | 1066 | 110 | melocotón | 2948 | 130 |
| fresa | 1228 | 130 | cacahuete | 3110 | 150 |
| cereza | 1400 | 130 | frambuesa | 3302 | 110 |
| zanahoria | 1582 | 110 | tomate | 3454 | 150 |
| seta | 1734 | 150 | ensalada | 3637 | 130 |

Reglas del juego:

| Regla | Valor |
| --- | --- |
| Serpiente inicial | 3 segmentos, en el centro, mirando a la derecha |
| Puntos por fruta | `10 × nivel` |
| Nivel | `floor(frutas / 5) + 1` |
| Velocidad (casillas por segundo) | `min(16, 8 + (nivel − 1))` |
| Fin de partida | Salirse del tablero o chocar con el propio cuerpo |

Convenciones:

- El motor cumple el contrato de `lib/asteroids/engine.ts`: `setPaused`, `destroy`, `onStats` solo al cambiar y `onGameOver` una vez.
- La serpiente avanza casilla a casilla con un acumulador de tiempo; `dt` tiene un máximo de 0,05 s.
- El multiplicador de una fruta es el nivel anterior a comerla.
- La fruta aparece solo en casillas libres.
- Entrar en la casilla que la cola deja libre en ese mismo paso no es choque.
- Si la serpiente ocupa las 300 casillas, la partida termina.
- Se guardan hasta 2 giros en cola y se aplica uno por paso. Se ignora un giro igual u opuesto a la última dirección en cola.
- La partida arranca con la primera dirección válida. `←` y `A` no la arrancan, porque serían un giro de 180°.
- Antes de arrancar, el canvas muestra «PULSA UNA FLECHA O WASD».
- `W` `A` `S` `D` se leen por `event.code`, para que no dependan de la distribución del teclado.
- El motor no gestiona la tecla `P` e ignora las pulsaciones con `Ctrl`, `Meta` o `Alt`.
- `preventDefault` solo sobre las 8 teclas de dirección y solo con la partida activa.
- Cada fruta se dibuja centrada en su casilla, a escala para caber en 38×38 px sin deformarse.
- La imagen se carga al crear la partida y el bucle arranca cuando está lista. Si `destroy` llega antes, el bucle no arranca.
- Al terminar, el motor dibuja la última escena sin texto, llama a `onStats` y después a `onGameOver`.
- El botón FIN abre el modal.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de componentes de cliente y de Cache Components.

1. Copiar `fruits.png` a `public/games/serpentina/`, añadir `CREDITS.md` y crear `lib/serpentina/sprites.ts`. Verificar: `npm run build` y `npm run lint` pasan.
2. Crear `lib/serpentina/engine.ts` con el tablero, el movimiento, los controles, las colisiones, la fruta, la puntuación y el dibujo. Verificar: `npm run build` y `npm run lint` pasan.
3. Crear `components/serpentina-game.tsx`. Verificar: `npm run build` pasa.
4. Añadir la entrada `serpentina` al registro. Verificar: `npm run build` y `npm run lint` pasan.
5. Añadir en `app/globals.css` la clase `.serpentina-canvas` y el límite de altura de la pantalla CRT, usando `/frontend-design`. Verificar: `npm run build` pasa.
6. Escribir la migración en `supabase/migrations/` y aplicarla con `apply_migration`. Verificar: `/juegos/serpentina` muestra el ranking vacío, se puede jugar una partida completa y guardarla, el canvas llena la pantalla sin deformarse y el aviso aparece al emular un móvil.
7. Actualizar `CLAUDE.md` (estado del proyecto, sección «Juegos» y procedencia de las frutas). Verificar: `npm run build` y `npm run lint` pasan.

La migración va después del motor para que el catálogo nunca muestre «SERPENTINA» con el reproductor simulado.

---

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/juegos/serpentina` y `/juegos/serpentina/jugar` cargan, y «SERPENTINA» aparece en la biblioteca.
- [ ] Al empezar, la serpiente tiene 3 segmentos, está quieta y el canvas muestra el aviso de arranque.
- [ ] `↑`, `↓`, `→`, `W`, `S` y `D` arrancan la partida; `←` y `A` no.
- [ ] Las flechas y `W` `A` `S` `D` dirigen la serpiente sin que la página haga scroll durante la partida.
- [ ] No se puede girar 180°, ni pulsando dos teclas muy seguidas.
- [ ] Dos giros pulsados antes del siguiente paso se aplican los dos, uno por paso.
- [ ] En el nivel 1, cada fruta suma 10 puntos; en el nivel 2, 20.
- [ ] Cada fruta alarga la serpiente un segmento y aparece otra en una casilla libre.
- [ ] Con 5 frutas el nivel pasa a 02 y la velocidad sube de 8 a 9 casillas por segundo.
- [ ] La velocidad no pasa de 16 casillas por segundo.
- [ ] Las frutas cambian de sprite, se ven sin deformarse y no muestran recortes de otra fruta.
- [ ] Salirse por cualquiera de los cuatro bordes termina la partida.
- [ ] Chocar con el propio cuerpo termina la partida.
- [ ] El HUD muestra puntuación, frutas y nivel reales del motor, sin vidas.
- [ ] El canvas no dibuja puntuación, frutas, nivel ni GAME OVER propios.
- [ ] Al terminar la partida aparece el modal con la puntuación final igual a la del HUD.
- [ ] FIN abre el mismo modal y la partida queda congelada.
- [ ] «JUGAR DE NUEVO» reinicia HUD, canvas y estado del guardado.
- [ ] Guardar la puntuación crea una sola fila en `scores`, visible en `/juegos/serpentina` y en `/salon` sin recargar.
- [ ] Con 0 puntos no se ofrece guardar.
- [ ] PAUSA y la tecla `P` congelan y reanudan el juego, sin saltos al reanudar.
- [ ] Al cambiar de pestaña o ventana, el juego se pausa solo.
- [ ] Al salir a otra ruta y volver, la partida empieza de cero, sin modal abierto y sin ir más rápido.
- [ ] En un dispositivo táctil emulado se ve el aviso de teclado.
- [ ] En una ventana de escritorio de 1280×900, el tablero se ve entero sin hacer scroll.
- [ ] Asteroids, Caída y Bloque Buster funcionan como antes.
- [ ] `references/` no se modifica.

---

## Decisiones tomadas y descartadas

- **Sí:** recuperar «SERPENTINA» con id, título, texto corto, categoría, color, portada, cifras y orden originales. Solo cambia «núcleos magenta» por «fruta fresca». Decisión del usuario.
- **No:** fila nueva «SNAKE».
- **Sí:** el borde mata. **No:** atravesar de lado a lado. Decisión del usuario.
- **Sí:** todas las frutas valen lo mismo, multiplicado por el nivel. Decisión del usuario.
- **Sí:** nivel cada 5 frutas, de 8 a 16 casillas por segundo. Decisión del usuario.
- **Sí:** tablero de 20×15, que llena la pantalla 4:3. Decisión del usuario.
- **Sí:** flechas y `W` `A` `S` `D`, con cola de 2 giros. Decisión del usuario.
- **Sí:** HUD con frutas y nivel, sin vidas. Decisión del usuario.
- **Sí:** serpiente neón dibujada en el canvas. **No:** pixel art ni tubo continuo. Decisión del usuario.
- **Sí:** esperar una tecla antes de moverse. Decisión del usuario.
- **No:** sonido, control táctil ni obstáculos. Decisión del usuario.
- **Sí:** corregir los nombres del atlas en `sprites.ts`, sin tocar `references/`.
- **Sí:** copiar `fruits.png` entero. **No:** recortar la fila en un archivo nuevo; el atlas ya da las coordenadas.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Las frutas proceden del Snake de Google (según `sprites.js`, vía spriters-resource) y no traen licencia: publicar la plataforma puede dar lugar a una reclamación. | Anotar la procedencia en `CREDITS.md`. Si hay que retirarlas, basta con sustituir la imagen y el atlas. |
| Con `cacheComponents: true`, la ruta conserva el estado de React mientras los efectos se desmontan: HUD o modal quedan desfasados. | Se reinician junto con la partida; hay un criterio específico. |
| El doble montaje de efectos en desarrollo duplica bucles o listeners, o una imagen que carga tarde arranca un bucle huérfano. | `destroy` cancela el `requestAnimationFrame`, retira los listeners y anula la carga de la imagen. |
| Las teclas del juego hacen scroll o impiden escribir en el campo de nombre (`W`, `A`, `S`, `D`). | `preventDefault` solo con la partida activa. |
| `fruits.png` no carga y la pantalla queda en negro. | Se registra el error en consola. |
| El proyecto remoto de Supabase es único: con la migración aplicada y la rama sin fusionar, el código de `main` mostraría «SERPENTINA» simulada y permitiría guardar sus puntuaciones. | Aplicar la migración cerca del merge y borrar desde el panel las filas de prueba. |

---

## Qué **no** está en este spec

- Sonido, obstáculos, bonus y otros modos de juego.
- Controles táctiles y gamepad.
- Autenticación y protección contra trampas.
- Otros juegos.

Cada uno de estos puntos, si se aborda, tendrá su propio spec.
