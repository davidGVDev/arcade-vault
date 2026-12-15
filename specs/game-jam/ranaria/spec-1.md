# SPEC GJ-ranaria-1 — Juego RANARIA (variante clásica)

> **Estado:** Borrador
> **Depende de:** SPEC 05 (juego Asteroids), SPEC 06 (tabla de juegos y leaderboard), SPEC 07 (registro de motores)
> **Tema:** Frogger. Juego «Ranaria»: cruce de carriles tipo Frogger (coste bajo-medio, alternativa barata).
> **Fecha:** 2026-12-15
> **Objetivo:** Crear desde cero el juego de cruce de carriles «RANARIA», con carretera, río y cuatro nenúfares por ronda, hacerlo jugable en `/juegos/ranaria/jugar` y guardar sus puntuaciones.

---

## Por qué existe este spec

El catálogo tuvo una entrada simulada «RANARIA» («Cruza la autopista de pixeles») que se borró del proyecto remoto porque no tenía juego. El tema pide un cruce de carriles al estilo Frogger con coste bajo-medio. Este spec la recupera con un motor propio: una rana cruza seis carriles de tráfico y cinco de río saltando sobre troncos, y debe ocupar cuatro nenúfares antes de que se acabe su tiempo. Todo se dibuja en el canvas, sin imágenes.

Es la variante **clásica**: tablero fijo, 3 vidas, tiempo por rana y rondas de nenúfares que suben la velocidad. Las alternativas son:

- `spec-2.md` (variante ascenso): camino infinito generado al azar, una sola vida, una niebla que avanza desde abajo y puntuación por distancia.
- `spec-3.md` (variante hora punta): solo carretera, sin río ni vidas, contrarreloj de 90 s con cruces de ida y vuelta y multiplicador de racha.

---

## Alcance

**Dentro:**

- Entrada `ranaria` en la tabla `games` con `has_leaderboard = true`, recuperando los datos de la entrada original.
- Motor en `lib/ranaria/` y componente `components/ranaria-game.tsx`, sin dependencias nuevas.
- Entrada `ranaria` en `components/game-registry.tsx`.
- Tablero fijo de 20×15 casillas de 40 px: acera de salida, 6 carriles de carretera, mediana, 5 carriles de río y orilla con 4 nenúfares.
- La rana salta casilla a casilla; en el río viaja sobre los troncos.
- Pierde una vida al chocar con un vehículo, caer al agua, salir del canvas arrastrada por un tronco, entrar en los juncos o en un nenúfar ocupado, o agotar sus 30 s.
- Puntos por avance, por llegar a un nenúfar (con bonus por tiempo restante) y por completar la ronda.
- Ronda nueva al ocupar los 4 nenúfares, con más velocidad hasta el nivel 8.
- 3 vidas; la partida termina al perder la tercera.
- Barra de tiempo de la rana dibujada en el canvas (información propia de la partida).
- HUD de la plataforma con puntuación, vidas y nivel.
- Modal de fin de partida de la plataforma, con guardado de la puntuación en el leaderboard.
- Ranking en `/juegos/ranaria` y en `/salon`.
- PAUSA (botón y tecla `P`), FIN, «JUGAR DE NUEVO» y pausa automática al perder el foco.
- Controles de teclado: flechas y `W` `A` `S` `D`.
- Aviso de que se necesita teclado en dispositivos táctiles.
- Canvas de 800×600 escalado a la pantalla CRT, limitada a la altura de la ventana para que el tablero se vea entero.
- Rana, vehículos, troncos y nenúfares en neón dibujados en el canvas.
- Ajustes de interfaz diseñados con la skill `/frontend-design`.

**Fuera de alcance (para specs futuros):**

- Sonido.
- Controles táctiles y gamepad.
- Tortugas que se sumergen, enemigos en el río o en la orilla, bonus dentro de los nenúfares y vidas extra.
- Animación de salto intermedia (el salto es instantáneo).
- Sprites o imágenes.
- Autenticación y medidas contra trampas.
- Cambiar la portada (`cover-rana`) o las cifras de muestra (`best`, `plays`).
- Tests automatizados.

---

## Modelo de datos

No cambia el esquema. Se añade una fila a `games`:

```sql
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, has_leaderboard, sort_order)
values
  ('ranaria', 'RANARIA',
   'Cruza la autopista de pixeles.',
   'Salta entre carriles de coches a toda velocidad y troncos a la deriva en el río. Llega a los nenúfares antes de que se acabe el tiempo.',
   'ARCADE', 'cover-rana', 'green', 18900, '6.4K', true, 7)
on conflict (id) do update
  set long = excluded.long, has_leaderboard = excluded.has_leaderboard;
```

El `on conflict` es necesario porque en una base nueva la primera migración ya inserta `ranaria`. `sort_order = 7` es el original y está libre en el proyecto remoto (hoy usa 1, 2, 3 y 6). La portada `cover-rana` ya existe en `app/globals.css`.

Interfaz del motor:

```ts
// lib/ranaria/engine.ts
export type RanariaStats = {
  score: number;
  lives: number; // 3 al empezar, 0 al perder
  level: number; // ronda actual, desde 1
};

export interface RanariaCallbacks {
  onStats: (stats: RanariaStats) => void;
  onGameOver: (finalScore: number) => void;
}

export interface RanariaGame {
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

export function createRanariaGame(
  canvas: HTMLCanvasElement,
  callbacks: RanariaCallbacks,
): RanariaGame;
```

Archivos:

| Archivo | Contenido |
| --- | --- |
| `lib/ranaria/lanes.ts` | Constantes del tablero y tabla de carriles |
| `lib/ranaria/engine.ts` | Estado, reglas, dibujo y bucle |
| `components/ranaria-game.tsx` | Canvas y ciclo de vida del motor |

No hay assets: todo se dibuja en el canvas.

Entrada en el registro:

| Campo | Valor |
| --- | --- |
| `initialStats` | `{ score: 0, lives: 3, level: 1 }` |
| `hud` | Vidas (`hearts`), Nivel (`padded`) |
| `controls` | `←` `↑` `↓` `→` saltar · `W` `A` `S` `D` saltar |

Tablero (filas de arriba abajo, casillas de 40 px):

| Fila | Zona |
| --- | --- |
| 0 | Orilla: nenúfares en las columnas 2, 7, 12 y 17; juncos en el resto |
| 1–5 | Río (5 carriles de troncos) |
| 6 | Mediana (segura) |
| 7–12 | Carretera (6 carriles de vehículos) |
| 13 | Acera de salida (segura) |
| 14 | Franja de la barra de tiempo (no jugable) |

Carriles (velocidad base en px/s; `←` va hacia la izquierda):

| Fila | Sentido | Objeto | Longitud (px) | Cantidad | Velocidad base |
| --- | --- | --- | --- | --- | --- |
| 1 | ← | tronco | 120 | 3 | 80 |
| 2 | → | tronco | 160 | 3 | 40 |
| 3 | ← | tronco | 80 | 4 | 90 |
| 4 | → | tronco | 160 | 2 | 70 |
| 5 | ← | tronco | 120 | 3 | 50 |
| 7 | → | camión | 120 | 2 | 50 |
| 8 | ← | coche | 40 | 4 | 100 |
| 9 | → | furgoneta | 80 | 3 | 70 |
| 10 | ← | deportivo | 40 | 2 | 140 |
| 11 | → | camioneta | 40 | 3 | 80 |
| 12 | ← | coche | 40 | 3 | 60 |

Reglas del juego:

| Regla | Valor |
| --- | --- |
| Rana inicial | Columna 10, fila 13 (`x = 400`, `y = 520`) |
| Avance a una fila no pisada por esta rana | 10 puntos |
| Llegar a un nenúfar libre | `50 + 10 × floor(segundos restantes)` |
| Ocupar los 4 nenúfares (ronda completa) | `500 × nivel`; después, `nivel + 1` |
| Factor de velocidad | `1 + 0,15 × (min(nivel, 8) − 1)` (de 1,00 a 2,05) |
| Velocidad de un carril | `velocidad base × factor` |
| Tiempo por rana | 30 s |
| Vidas | 3 |
| Fin de partida | Perder la tercera vida |
| Puntuación máxima | Se recorta a 10.000.000 |

Pierde una vida:

| Causa | Condición |
| --- | --- |
| Atropello | En la carretera, el intervalo `[x + 6, x + 34]` de la rana se solapa con un vehículo de su fila |
| Agua | En el río, el centro `x + 20` de la rana no está sobre ningún tronco de su fila |
| Arrastre | El centro de la rana sale de `[0, 800]` |
| Orilla | Llega a la fila 0 fuera de un nenúfar o en uno ocupado |
| Tiempo | El tiempo de la rana llega a 0 |

Convenciones:

- El motor cumple el contrato de `lib/asteroids/engine.ts`: `setPaused`, `destroy`, `onStats` solo al cambiar y `onGameOver` una vez.
- `x` e `y` son la esquina superior izquierda de la casilla de la rana, en píxeles del canvas. `dt` tiene un máximo de 0,05 s.
- Cada carril es una cinta circular de 960 px (el canvas más 160 px ocultos). Sus objetos se reparten a distancias iguales (`960 / cantidad`), con un desfase inicial de `fila × 37` px, y reaparecen por el lado contrario al salir.
- Cada pulsación es un salto de 40 px, instantáneo. Se ignoran las repeticiones (`event.repeat`). Un salto que dejaría la rana fuera de `[0, 760]` en horizontal, o por debajo de la fila 13, se ignora.
- En el río la `x` de la rana es continua: el tronco la arrastra a su velocidad. Al saltar del río a la mediana o a la orilla, la `x` se ajusta a la columna más cercana (`round(x / 40) × 40`) y es esa columna la que decide si entra en un nenúfar.
- Las colisiones se comprueban en cada fotograma, después de mover objetos y rana. Un salto solo puntúa si la rana sobrevive al aterrizar; el avance a la fila 0 solo puntúa si entra en un nenúfar libre.
- Al llegar a un nenúfar, la rana se queda dibujada en él y sale otra rana desde la casilla inicial con 30 s. Al completar la ronda, los nenúfares se vacían y los carriles conservan su posición con la nueva velocidad.
- Al perder una vida con vidas restantes, la rana queda marcada en el sitio 0,5 s (sin aceptar saltos ni descontar tiempo) y después sale otra desde la casilla inicial con 30 s. El HUD descuenta el corazón al instante.
- El tráfico y los troncos se mueven desde el principio, pero el tiempo no corre hasta la primera pulsación de una de las 8 teclas. Antes, el canvas muestra «PULSA UNA FLECHA O WASD».
- La barra de tiempo ocupa la fila 14 y mengua de forma proporcional: verde, amarilla por debajo de 10 s y magenta por debajo de 5 s. No muestra cifras.
- `W` `A` `S` `D` se leen por `event.code`, para que no dependan de la distribución del teclado.
- El motor no gestiona la tecla `P` e ignora las pulsaciones con `Ctrl`, `Meta` o `Alt`.
- `preventDefault` solo sobre las 8 teclas de salto y solo con la partida activa.
- Colores: rana `#00ff88`, vehículos en magenta, amarillo y cian según el carril, troncos ámbar, agua azul oscuro, carretera negra con líneas discontinuas tenues.
- Al perder la tercera vida, el motor dibuja la última escena sin texto, llama a `onStats` con `lives: 0` y después a `onGameOver`, sin esperar los 0,5 s.
- El botón FIN abre el modal sin restar vidas.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de componentes de cliente y de Cache Components.

1. Crear `lib/ranaria/lanes.ts` con las constantes del tablero y la tabla de carriles. Verificar: `npm run build` y `npm run lint` pasan.
2. Crear `lib/ranaria/engine.ts` con el bucle, los carriles, el dibujo del tablero y el salto de la rana. Verificar: `npm run build` y `npm run lint` pasan.
3. Completar el motor con colisiones, arrastre de los troncos, nenúfares, tiempo, vidas, puntuación y niveles. Verificar: `npm run build` y `npm run lint` pasan.
4. Crear `components/ranaria-game.tsx` siguiendo `components/serpentina-game.tsx`. Verificar: `npm run build` pasa.
5. Añadir la entrada `ranaria` al registro. Verificar: `npm run build` y `npm run lint` pasan.
6. Añadir en `app/globals.css` la clase `.ranaria-canvas` y el límite de altura de la pantalla CRT, usando `/frontend-design`. Verificar: `npm run build` pasa.
7. Escribir la migración en `supabase/migrations/` y aplicarla con `apply_migration`. Verificar: `/juegos/ranaria` muestra el ranking vacío, se puede jugar una partida completa y guardarla, el canvas llena la pantalla sin deformarse y el aviso aparece al emular un móvil.
8. Actualizar `CLAUDE.md` (estado del proyecto y sección «Juegos»). Verificar: `npm run build` y `npm run lint` pasan.

La migración va después del motor para que el catálogo nunca muestre «RANARIA» con el reproductor simulado.

---

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/juegos/ranaria` y `/juegos/ranaria/jugar` cargan, y «RANARIA» aparece en la biblioteca con la portada `cover-rana`.
- [ ] Al empezar, la rana está en la columna 10 de la acera, la barra de tiempo está llena y quieta, y el canvas muestra el aviso de arranque.
- [ ] Vehículos y troncos se mueven antes de la primera pulsación; el tiempo empieza a correr con ella.
- [ ] Cada pulsación de las flechas o de `W` `A` `S` `D` hace un solo salto de 40 px; mantenerla pulsada no repite, y la página no hace scroll.
- [ ] `↓` en la acera de salida y los saltos laterales contra el borde no hacen nada.
- [ ] Cada salto a una fila no pisada por la rana actual suma 10; bajar y volver a subir no suma. Un cruce completo suma 130 por avance.
- [ ] Llegar a un nenúfar libre con 18,4 s restantes suma 230, además de los 130 del avance.
- [ ] Saltar a los juncos o a un nenúfar ocupado cuesta una vida.
- [ ] Completar la ronda 1 sin perder vidas, llegando siempre con 20 s restantes, deja 2.020 puntos: `4 × (130 + 50 + 200) + 500`.
- [ ] Al ocupar el 4.º nenúfar, el nivel pasa a 02 y los nenúfares se vacían.
- [ ] En el nivel 2, el carril de la fila 12 va a 69 px/s (60 × 1,15). En el nivel 8, el de la fila 10 va a 287 px/s (140 × 2,05), y en el nivel 9 sigue a 287.
- [ ] Un vehículo que toca la rana le quita una vida.
- [ ] Caer al agua le quita una vida; sobre un tronco, la rana viaja con él y muere si su centro sale del canvas.
- [ ] Al saltar de un tronco a la mediana, la rana queda alineada con una columna.
- [ ] Sin llegar a un nenúfar, la rana pierde una vida a los 30 s.
- [ ] Tras perder una vida, la siguiente rana sale a los 0,5 s desde la acera con la barra llena.
- [ ] El HUD empieza con tres corazones y nivel 01, y muestra la puntuación, las vidas y el nivel reales del motor.
- [ ] El canvas no dibuja puntuación, vidas, nivel ni GAME OVER propios; solo la barra de tiempo, sin cifras.
- [ ] Al perder la tercera vida aparece el modal con la puntuación final igual a la del HUD, y el HUD queda sin corazones.
- [ ] FIN abre el mismo modal y la partida queda congelada.
- [ ] «JUGAR DE NUEVO» reinicia HUD, canvas y estado del guardado.
- [ ] Guardar la puntuación crea una sola fila en `scores`, visible en `/juegos/ranaria` y en `/salon` sin recargar.
- [ ] Con 0 puntos no se ofrece guardar.
- [ ] PAUSA y la tecla `P` congelan y reanudan el juego, sin saltos al reanudar y sin que corra el tiempo de la rana.
- [ ] Al cambiar de pestaña o ventana, el juego se pausa solo.
- [ ] Pulsar `Espacio` después de usar el botón PAUSA no vuelve a activar el botón.
- [ ] Al salir a otra ruta y volver, la partida empieza de cero, sin modal abierto y sin ir más rápido.
- [ ] En un dispositivo táctil emulado se ve el aviso de teclado.
- [ ] En una ventana de escritorio de 1280×900, el tablero se ve entero sin hacer scroll.
- [ ] Asteroids, Caída, Bloque Buster y Serpentina funcionan como antes.
- [ ] `references/` no se modifica.

---

## Decisiones tomadas y descartadas

- **Sí:** recuperar la entrada «RANARIA» con id, título, textos, categoría, color, portada, cifras y `sort_order = 7` originales, con `insert ... on conflict`, como se hizo con Serpentina. El texto largo original ya describe esta variante. **Decisión del agente (pendiente de revisión):** evita una fila nueva y reutiliza una portada que ya encaja.
- **No:** llamarlo «FROGGER» ni recrear sus personajes, su tablero, sus tortugas, sus cocodrilos ni sus cinco casas. **Decisión del agente (pendiente de revisión):** el tema pide un cruce de carriles; se diseña uno original del mismo género.
- **Sí:** 4 nenúfares en las columnas 2, 7, 12 y 17. **Decisión del agente (pendiente de revisión):** con 20 columnas, cuatro nenúfares quedan simétricos y se diferencian de las cinco casas del original.
- **Sí:** solo troncos en el río. **No:** tortugas que se sumergen. **Decisión del agente (pendiente de revisión):** mantiene el coste bajo; queda fuera de alcance.
- **Sí:** todo dibujado en el canvas, en neón. **No:** sprites. **Decisión del agente (pendiente de revisión):** coste bajo, sin licencias y coherente con Serpentina y la portada.
- **Sí:** salto instantáneo de una casilla por pulsación, sin repetición. **Decisión del agente (pendiente de revisión):** evita muertes por mantener una tecla y simplifica las colisiones.
- **Sí:** 3 vidas y 30 s por rana. **Decisión del agente (pendiente de revisión):** partidas de pocos minutos, comparables a Asteroids y Bloque Buster.
- **Sí:** el bonus por tiempo premia la rapidez sin cambiar el criterio «mayor es mejor». **Decisión del agente (pendiente de revisión).**
- **Sí:** la velocidad deja de subir en el nivel 8 (factor 2,05). **Decisión del agente (pendiente de revisión):** a partir de ahí, el carril más rápido (287 px/s) cruza el canvas en menos de 3 s; más sería injugable.
- **Sí:** barra de tiempo en el canvas, sin cifras. **No:** tiempo en el HUD. **Decisión del agente (pendiente de revisión):** el contrato permite información propia de la partida; el HUD se queda con vidas y nivel como Asteroids.
- **Sí:** tráfico en movimiento antes de la primera tecla, con el tiempo parado. **Decisión del agente (pendiente de revisión):** el jugador ve el tablero vivo sin perder segundos.
- **Sí:** limitar la pantalla CRT a la altura de la ventana, como en Caída, Bloque Buster y Serpentina. **Decisión del agente (pendiente de revisión):** la salida está abajo y los nenúfares arriba.
- **Sí:** el aviso táctil común, abajo. **Decisión del agente (pendiente de revisión):** sin teclado no se puede jugar de todos modos.
- **Sí:** recortar la puntuación a 10.000.000. **Decisión del agente (pendiente de revisión):** el bonus de ronda crece con el nivel; incluso con el máximo teórico, 30 rondas no llegan a 300.000 puntos.
- **No:** sonido. **Decisión del agente (pendiente de revisión):** queda para otro spec, como en los demás juegos.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Con `cacheComponents: true`, la ruta conserva el estado de React mientras los efectos se desmontan: HUD o modal quedan desfasados. | Se reinician junto con la partida; hay un criterio específico. |
| El doble montaje de efectos en desarrollo duplica bucles o listeners. | `destroy` cancela el `requestAnimationFrame` y retira los listeners. |
| Las teclas del juego hacen scroll o impiden escribir en el campo de nombre (`W`, `A`, `S`, `D`). | `preventDefault` solo con la partida activa. |
| El proyecto remoto de Supabase es único: con la migración aplicada y la rama sin fusionar, el código de `main` mostraría «RANARIA» simulada y permitiría guardar sus puntuaciones. | Aplicar la migración cerca del merge y borrar desde el panel las filas de prueba. |
| La tabla de carriles deja algún cruce injugable o demasiado fácil. | Los carriles viven en `lib/ranaria/lanes.ts` y se ajustan sin tocar las reglas; los criterios de velocidad se recalculan con el factor. |
| El ajuste de la `x` al salir del río confunde al jugador cerca de un nenúfar. | La tolerancia es de ±20 px y está documentada; el nenúfar se dibuja del ancho de una casilla. |
| La tarjeta muestra un `best` de muestra (18.900) que no corresponde al ranking real. | Riesgo aceptado: las cifras de muestra no cambian. |
| Con pestañas en segundo plano, un `dt` grande haría saltar los vehículos sobre la rana. | `dt` tiene un máximo de 0,05 s y la plataforma pausa al perder el foco. |

---

## Qué **no** está en este spec

- Sonido, tortugas, enemigos, bonus en los nenúfares, vidas extra y sprites.
- Controles táctiles y gamepad.
- Autenticación y protección contra trampas.
- Otros juegos.

Cada uno de estos puntos, si se aborda, tendrá su propio spec.
