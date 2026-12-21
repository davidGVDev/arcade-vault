# SPEC GJ-ranaria-3 — Juego RANARIA (variante hora punta)

> **Estado:** Borrador
> **Depende de:** SPEC 05 (juego Asteroids), SPEC 06 (tabla de juegos y leaderboard), SPEC 07 (registro de motores)
> **Tema:** Frogger. Juego «Ranaria»: cruce de carriles tipo Frogger (coste bajo-medio, alternativa barata).
> **Fecha:** 2026-12-15
> **Objetivo:** Crear desde cero el juego de cruce de carriles «RANARIA» como contrarreloj de 90 s con cruces de ida y vuelta por una autopista, hacerlo jugable en `/juegos/ranaria/jugar` y guardar sus puntuaciones.

---

## Por qué existe este spec

El catálogo tuvo una entrada simulada «RANARIA» («Cruza la autopista de pixeles») que se borró del proyecto remoto porque no tenía juego. El tema pide un cruce de carriles al estilo Frogger con coste bajo-medio. Este spec la recupera con el motor más barato de las tres variantes: solo carretera, sin río ni troncos que arrastren a la rana. La rana cruza una autopista de doce carriles de una acera a la otra, ida y vuelta, durante 90 s; cada cruce seguido sin golpes vale más.

Es la variante **hora punta**: sin vidas, la partida termina por tiempo, un golpe resta segundos y rompe la racha, y la velocidad sube con cada cruce. Las alternativas son:

- `spec-1.md` (variante clásica): tablero fijo con carretera, río y 4 nenúfares por ronda, 3 vidas, 30 s por rana y niveles.
- `spec-2.md` (variante ascenso): camino infinito generado al azar, una sola vida, una niebla que avanza desde abajo y puntuación por distancia.

---

## Alcance

**Dentro:**

- Entrada `ranaria` en la tabla `games` con `has_leaderboard = true`, recuperando los datos de la entrada original con el texto largo adaptado.
- Motor en `lib/ranaria/` y componente `components/ranaria-game.tsx`, sin dependencias nuevas.
- Entrada `ranaria` en `components/game-registry.tsx`.
- Tablero fijo de 20×15 casillas de 40 px: acera norte, 6 carriles, mediana, 6 carriles y acera sur.
- La rana salta casilla a casilla y cruza de una acera a la otra; al llegar, el destino pasa a ser la acera contraria.
- Puntos por avance dentro de cada cruce y por cada cruce completado, multiplicado por la racha (hasta ×5).
- Un atropello resta 3 s, devuelve la rana a la acera de salida del cruce y reinicia la racha. No hay vidas.
- La velocidad del tráfico sube un 5 % por cruce, hasta el doble.
- La partida dura 90 s y termina cuando el tiempo llega a 0.
- HUD de la plataforma con puntuación, tiempo, cruces y racha.
- Modal de fin de partida de la plataforma, con guardado de la puntuación en el leaderboard.
- Ranking en `/juegos/ranaria` y en `/salon`.
- PAUSA (botón y tecla `P`), FIN, «JUGAR DE NUEVO» y pausa automática al perder el foco.
- Controles de teclado: flechas y `W` `A` `S` `D`.
- Aviso de que se necesita teclado en dispositivos táctiles.
- Canvas de 800×600 escalado a la pantalla CRT, limitada a la altura de la ventana para que el tablero se vea entero.
- Rana y vehículos en neón dibujados en el canvas, con la acera de destino resaltada.
- Ajustes de interfaz diseñados con la skill `/frontend-design`.

**Fuera de alcance (para specs futuros):**

- Sonido.
- Controles táctiles y gamepad.
- Río, troncos, nenúfares y cualquier objeto que arrastre a la rana.
- Bonus de tiempo, objetos que recoger y power-ups.
- Selector de duración de la partida.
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
   'Hora punta en la autopista de pixeles. Cruza una y otra vez entre coches a toda velocidad, encadena cruces sin golpes y exprime cada segundo del reloj.',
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
  time: number; // segundos restantes, redondeados hacia arriba: de 90 a 0
  crossings: number; // cruces completados
  streak: number; // multiplicador del próximo cruce: de 1 a 5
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
| `initialStats` | `{ score: 0, time: 90, crossings: 0, streak: 1 }` |
| `hud` | Tiempo (`number`), Cruces (`number`), Racha (`number`) |
| `controls` | `←` `↑` `↓` `→` saltar · `W` `A` `S` `D` saltar |

Tablero (filas de arriba abajo, casillas de 40 px):

| Fila | Zona |
| --- | --- |
| 0 | Acera norte (segura) |
| 1–6 | Carretera norte (6 carriles) |
| 7 | Mediana (segura) |
| 8–13 | Carretera sur (6 carriles) |
| 14 | Acera sur (segura, salida) |

Carriles (velocidad base en px/s; `←` va hacia la izquierda):

| Fila | Sentido | Objeto | Longitud (px) | Cantidad | Velocidad base |
| --- | --- | --- | --- | --- | --- |
| 1 | → | coche | 40 | 3 | 70 |
| 2 | ← | furgoneta | 80 | 2 | 60 |
| 3 | → | deportivo | 40 | 2 | 150 |
| 4 | ← | coche | 40 | 4 | 90 |
| 5 | → | camión | 120 | 2 | 50 |
| 6 | ← | coche | 40 | 3 | 110 |
| 8 | → | coche | 40 | 3 | 80 |
| 9 | ← | camión | 120 | 2 | 55 |
| 10 | → | furgoneta | 80 | 3 | 65 |
| 11 | ← | deportivo | 40 | 2 | 140 |
| 12 | → | coche | 40 | 4 | 95 |
| 13 | ← | coche | 40 | 3 | 60 |

Reglas del juego:

| Regla | Valor |
| --- | --- |
| Rana inicial | Columna 10, fila 14 (`x = 400`, `y = 560`), con destino la acera norte |
| Avance a una fila más cercana al destino que cualquiera de este cruce | 10 puntos (140 por cruce completo) |
| Cruce completado (llegar a la acera de destino) | `100 × racha`; después, `racha = min(5, racha + 1)` |
| Atropello | −3 s, `racha = 1` y la rana vuelve a la acera de salida del cruce |
| Factor de velocidad | `min(2, 1 + 0,05 × cruces)` |
| Velocidad de un carril | `velocidad base × factor` |
| Duración | 90 s |
| Fin de partida | El tiempo llega a 0 |

Un atropello ocurre cuando el intervalo `[x + 6, x + 34]` de la rana se solapa con un vehículo de su fila.

Convenciones:

- El motor cumple el contrato de `lib/asteroids/engine.ts`: `setPaused`, `destroy`, `onStats` solo al cambiar y `onGameOver` una vez.
- `x` e `y` son la esquina superior izquierda de la casilla de la rana, en píxeles del canvas; la `x` es siempre múltiplo de 40. `dt` tiene un máximo de 0,05 s.
- Cada carril es una cinta circular de 960 px (el canvas más 160 px ocultos). Sus objetos se reparten a distancias iguales (`960 / cantidad`), con un desfase inicial de `fila × 37` px, y reaparecen por el lado contrario al salir.
- Cada pulsación es un salto de 40 px, instantáneo. Se ignoran las repeticiones (`event.repeat`). Un salto que dejaría la rana fuera del tablero se ignora. Se puede retroceder.
- Las filas ya puntuadas en un cruce no vuelven a puntuar en ese cruce, tampoco después de un atropello. Al completarlo, el cruce siguiente empieza de cero hacia la acera contraria, desde la columna en la que llegó la rana.
- Las colisiones se comprueban en cada fotograma, después de mover vehículos y rana. Un salto solo puntúa si la rana sobrevive al aterrizar.
- Tras un atropello, la rana queda marcada en el sitio 0,5 s sin aceptar saltos y después aparece en la acera de salida del cruce, en la columna en la que lo empezó. El reloj sigue corriendo.
- El reloj no corre hasta la primera pulsación de una de las 8 teclas. Antes, el tráfico ya se mueve y el canvas muestra «PULSA UNA FLECHA O WASD».
- `time` es el tiempo restante redondeado hacia arriba: `onStats` se llama cuando cambia ese entero, no en cada fotograma.
- La acera de destino se dibuja resaltada y con una flecha que parpadea. El canvas no muestra cifras.
- `W` `A` `S` `D` se leen por `event.code`, para que no dependan de la distribución del teclado.
- El motor no gestiona la tecla `P` e ignora las pulsaciones con `Ctrl`, `Meta` o `Alt`.
- `preventDefault` solo sobre las 8 teclas de salto y solo con la partida activa.
- Colores: rana `#00ff88`, vehículos en magenta, amarillo y cian según el carril, asfalto negro con líneas discontinuas tenues, aceras y mediana gris oscuro.
- Al llegar el tiempo a 0 (también por la resta de un atropello), el motor dibuja la última escena sin texto, llama a `onStats` con `time: 0` y después a `onGameOver`.
- El botón FIN abre el modal.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de componentes de cliente y de Cache Components.

1. Crear `lib/ranaria/lanes.ts` con las constantes del tablero y la tabla de carriles. Verificar: `npm run build` y `npm run lint` pasan.
2. Crear `lib/ranaria/engine.ts` con el bucle, los carriles, el salto, los atropellos, el reloj, la racha, la puntuación y el dibujo. Verificar: `npm run build` y `npm run lint` pasan.
3. Crear `components/ranaria-game.tsx` siguiendo `components/serpentina-game.tsx`. Verificar: `npm run build` pasa.
4. Añadir la entrada `ranaria` al registro. Verificar: `npm run build` y `npm run lint` pasan.
5. Añadir en `app/globals.css` la clase `.ranaria-canvas` y el límite de altura de la pantalla CRT, usando `/frontend-design`. Verificar: `npm run build` pasa.
6. Escribir la migración en `supabase/migrations/` y aplicarla con `apply_migration`. Verificar: `/juegos/ranaria` muestra el ranking vacío, se puede jugar una partida completa y guardarla, el canvas llena la pantalla sin deformarse y el aviso aparece al emular un móvil.
7. Actualizar `CLAUDE.md` (estado del proyecto y sección «Juegos»). Verificar: `npm run build` y `npm run lint` pasan.

La migración va después del motor para que el catálogo nunca muestre «RANARIA» con el reproductor simulado.

---

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/juegos/ranaria` y `/juegos/ranaria/jugar` cargan, y «RANARIA» aparece en la biblioteca con la portada `cover-rana` y el texto largo nuevo.
- [ ] Al empezar, la rana está en la columna 10 de la acera sur, la acera norte está resaltada como destino y el canvas muestra el aviso de arranque.
- [ ] El tráfico se mueve antes de la primera pulsación; el reloj del HUD se queda en 90 hasta ella.
- [ ] Cada pulsación de las flechas o de `W` `A` `S` `D` hace un solo salto de 40 px; mantenerla pulsada no repite, la rana no sale del tablero y la página no hace scroll.
- [ ] Cada salto a una fila más cercana al destino que las ya pisadas en el cruce suma 10; retroceder y volver a avanzar no suma.
- [ ] Los dos primeros cruces sin atropellos suman 580 puntos: `(140 + 100) + (140 + 200)`. Racha queda en 3.
- [ ] Al completar un cruce, la acera contraria pasa a ser el destino y la rana sigue en la columna en la que llegó.
- [ ] Cinco cruces seguidos sin atropellos dejan 2.200 puntos y Racha en 5; el sexto suma `140 + 500`.
- [ ] Un atropello con 10 s restantes deja el reloj en 7, Racha en 1 y la rana en la acera de salida del cruce tras 0,5 s.
- [ ] Tras un atropello, las filas ya puntuadas en ese cruce no vuelven a sumar.
- [ ] Tras 4 cruces, el carril de la fila 13 va a 72 px/s (60 × 1,20). Tras 20 cruces, el de la fila 3 va a 300 px/s (150 × 2), y tras 25 sigue a 300.
- [ ] Un atropello con 2 s restantes termina la partida.
- [ ] A los 90 s de la primera pulsación (menos 3 por cada atropello) aparece el modal con la puntuación final igual a la del HUD.
- [ ] El HUD empieza con tiempo 90, cruces 0 y racha 1, y muestra los valores reales del motor; el tiempo baja de uno en uno.
- [ ] El canvas no dibuja puntuación, tiempo, cruces, racha, nivel ni GAME OVER propios.
- [ ] FIN abre el mismo modal y la partida queda congelada.
- [ ] «JUGAR DE NUEVO» reinicia HUD, canvas y estado del guardado.
- [ ] Guardar la puntuación crea una sola fila en `scores`, visible en `/juegos/ranaria` y en `/salon` sin recargar.
- [ ] Con 0 puntos no se ofrece guardar.
- [ ] PAUSA y la tecla `P` congelan y reanudan el juego, sin saltos al reanudar y sin que corra el reloj.
- [ ] Al cambiar de pestaña o ventana, el juego se pausa solo.
- [ ] Pulsar `Espacio` después de usar el botón PAUSA no vuelve a activar el botón.
- [ ] Al salir a otra ruta y volver, la partida empieza de cero, sin modal abierto y sin ir más rápido.
- [ ] En un dispositivo táctil emulado se ve el aviso de teclado.
- [ ] En una ventana de escritorio de 1280×900, el tablero se ve entero sin hacer scroll.
- [ ] Asteroids, Caída, Bloque Buster y Serpentina funcionan como antes.
- [ ] `references/` no se modifica.

---

## Decisiones tomadas y descartadas

- **Sí:** recuperar la entrada «RANARIA» con id, título, texto corto, categoría, color, portada, cifras y `sort_order = 7` originales, con `insert ... on conflict`, como se hizo con Serpentina. **Decisión del agente (pendiente de revisión):** evita una fila nueva y reutiliza una portada que ya encaja.
- **Sí:** cambiar el texto largo, que hablaba de troncos, nenúfares y tiempo por rana, por uno que describe la hora punta. **Decisión del agente (pendiente de revisión):** es el único dato de catálogo que difiere entre variantes.
- **No:** llamarlo «FROGGER» ni copiar sus personajes o su tablero. **Decisión del agente (pendiente de revisión):** se toma el género de cruce de carriles, no el juego.
- **Sí:** solo carretera. **No:** río ni troncos. **Decisión del agente (pendiente de revisión):** es la variante más barata: la `x` de la rana siempre es una columna y solo hay un tipo de colisión.
- **Sí:** contrarreloj de 90 s sin vidas. **Decisión del agente (pendiente de revisión):** la partida dura siempre lo mismo y todas las puntuaciones son comparables.
- **Sí:** el atropello resta 3 s y reinicia la racha. **No:** perder la partida. **Decisión del agente (pendiente de revisión):** el error cuesta, pero no corta una partida de 90 s.
- **Sí:** racha de ×1 a ×5 por cruces seguidos sin atropellos. **Decisión del agente (pendiente de revisión):** premia la precisión frente a cruzar a lo loco.
- **Sí:** 10 puntos por fila nueva de cada cruce, sin repetir tras un atropello. **Decisión del agente (pendiente de revisión):** un intento fallido puntúa algo, y no se pueden acumular puntos dejándose atropellar.
- **Sí:** velocidad +5 % por cruce, hasta el doble a los 20 cruces. **Decisión del agente (pendiente de revisión):** el carril más rápido llega a 300 px/s, esquivable; sin el tope, un buen jugador vería un tráfico injugable.
- **Sí:** tiempo, cruces y racha en el HUD. **No:** barra de tiempo en el canvas. **Decisión del agente (pendiente de revisión):** el tiempo es el estado central de la partida y el HUD admite números.
- **Sí:** todo dibujado en el canvas, en neón. **No:** sprites. **Decisión del agente (pendiente de revisión):** coste bajo, sin licencias y coherente con Serpentina y la portada.
- **Sí:** salto instantáneo de una casilla por pulsación, sin repetición. **Decisión del agente (pendiente de revisión):** evita atropellos por mantener una tecla.
- **Sí:** limitar la pantalla CRT a la altura de la ventana y mantener el aviso táctil común, abajo. **Decisión del agente (pendiente de revisión):** las dos aceras importan; sin teclado no se puede jugar de todos modos.
- **No:** recortar la puntuación. **Decisión del agente (pendiente de revisión):** el reloj la acota: incluso a 20 saltos por segundo serían unos 128 cruces y menos de 85.000 puntos, muy por debajo de 10.000.000.
- **No:** sonido. **Decisión del agente (pendiente de revisión):** queda para otro spec, como en los demás juegos.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Con `cacheComponents: true`, la ruta conserva el estado de React mientras los efectos se desmontan: HUD o modal quedan desfasados. | Se reinician junto con la partida; hay un criterio específico. |
| El doble montaje de efectos en desarrollo duplica bucles o listeners. | `destroy` cancela el `requestAnimationFrame` y retira los listeners. |
| Las teclas del juego hacen scroll o impiden escribir en el campo de nombre (`W`, `A`, `S`, `D`). | `preventDefault` solo con la partida activa. |
| El proyecto remoto de Supabase es único: con la migración aplicada y la rama sin fusionar, el código de `main` mostraría «RANARIA» simulada y permitiría guardar sus puntuaciones. | Aplicar la migración cerca del merge y borrar desde el panel las filas de prueba. |
| Sin río ni metas, el juego resulta monótono frente a las otras variantes. | La racha, el aumento de velocidad y el reloj dan progresión; si no basta, el río puede volver en otro spec. |
| La tabla de carriles deja algún cruce demasiado fácil o injugable a velocidad doble. | Los carriles viven en `lib/ranaria/lanes.ts` y se ajustan sin tocar las reglas; los criterios de velocidad se recalculan con el factor. |
| `onStats` por cada segundo del reloj parece contradecir «solo al cambiar». | Solo se llama cuando cambia el entero de `time`: una vez por segundo, nunca por fotograma. |
| La tarjeta muestra un `best` de muestra (18.900) por encima de lo habitual en 90 s. | Riesgo aceptado: las cifras de muestra no cambian. |
| Con pestañas en segundo plano, un `dt` grande haría saltar los vehículos sobre la rana o el reloj. | `dt` tiene un máximo de 0,05 s y la plataforma pausa al perder el foco. |

---

## Qué **no** está en este spec

- Sonido, río, troncos, nenúfares, bonus de tiempo, power-ups, selector de duración y sprites.
- Controles táctiles y gamepad.
- Autenticación y protección contra trampas.
- Otros juegos.

Cada uno de estos puntos, si se aborda, tendrá su propio spec.
