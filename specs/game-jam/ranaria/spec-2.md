# SPEC GJ-ranaria-2 — Juego RANARIA (variante ascenso)

> **Estado:** Borrador
> **Depende de:** SPEC 05 (juego Asteroids), SPEC 06 (tabla de juegos y leaderboard), SPEC 07 (registro de motores)
> **Tema:** Frogger. Juego «Ranaria»: cruce de carriles tipo Frogger (coste bajo-medio, alternativa barata).
> **Fecha:** 2026-12-15
> **Objetivo:** Crear desde cero el juego de cruce de carriles «RANARIA» como ascenso infinito por carreteras y ríos generados al azar, hacerlo jugable en `/juegos/ranaria/jugar` y guardar sus puntuaciones.

---

## Por qué existe este spec

El catálogo tuvo una entrada simulada «RANARIA» («Cruza la autopista de pixeles») que se borró del proyecto remoto porque no tenía juego. El tema pide un cruce de carriles al estilo Frogger con coste bajo-medio. Este spec la recupera con un motor propio en el que la rana no tiene meta: sube por un camino sin final de hierba, carreteras y ríos generados al azar, mientras una niebla avanza desde abajo y la obliga a no detenerse.

Es la variante **ascenso**: mundo con desplazamiento vertical, una sola vida, sin tiempo por rana y puntuación por la fila más alta alcanzada y por luciérnagas recogidas. Las alternativas son:

- `spec-1.md` (variante clásica): tablero fijo con carretera, río y 4 nenúfares por ronda, 3 vidas, 30 s por rana y niveles.
- `spec-3.md` (variante hora punta): solo carretera, sin río ni vidas, contrarreloj de 90 s con cruces de ida y vuelta y multiplicador de racha.

---

## Alcance

**Dentro:**

- Entrada `ranaria` en la tabla `games` con `has_leaderboard = true`, recuperando los datos de la entrada original con el texto largo adaptado.
- Motor en `lib/ranaria/` y componente `components/ranaria-game.tsx`, sin dependencias nuevas.
- Entrada `ranaria` en `components/game-registry.tsx`.
- Mundo de 20 columnas de 40 px y filas infinitas hacia arriba, generadas por tramos al azar: hierba (segura), carretera (vehículos) y río (troncos).
- Cámara que sigue a la rana hacia arriba y niebla que empuja el borde inferior de la pantalla cada vez más rápido.
- La rana salta casilla a casilla; en el río viaja sobre los troncos.
- Una sola vida: la partida termina al chocar con un vehículo, caer al agua, salir del canvas arrastrada por un tronco o quedar atrapada por la niebla.
- Puntos por cada fila nueva alcanzada y por cada luciérnaga recogida en la hierba.
- Dificultad que sube cada 25 filas: más velocidad de la niebla y de los carriles nuevos, con tope.
- HUD de la plataforma con puntuación, filas y luciérnagas. Sin vidas.
- Modal de fin de partida de la plataforma, con guardado de la puntuación en el leaderboard.
- Ranking en `/juegos/ranaria` y en `/salon`.
- PAUSA (botón y tecla `P`), FIN, «JUGAR DE NUEVO» y pausa automática al perder el foco.
- Controles de teclado: flechas y `W` `A` `S` `D`.
- Aviso de que se necesita teclado en dispositivos táctiles, arriba de la pantalla para no tapar a la rana.
- Canvas de 800×600 escalado a la pantalla CRT, limitada a la altura de la ventana para que se vea entero.
- Rana, vehículos, troncos, luciérnagas y niebla en neón dibujados en el canvas.
- Ajustes de interfaz diseñados con la skill `/frontend-design`.

**Fuera de alcance (para specs futuros):**

- Sonido.
- Controles táctiles y gamepad.
- Obstáculos en la hierba, trenes, tortugas, enemigos y power-ups.
- Semilla fija o mundo compartido entre jugadores.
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
   'Salta entre carriles de coches a toda velocidad y troncos a la deriva en un camino sin final. La niebla avanza a tu espalda: cada fila que ganas cuenta.',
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
  rows: number; // fila más alta alcanzada
  fireflies: number; // luciérnagas recogidas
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
| `lib/ranaria/world.ts` | Plantillas de carril y generación de filas por tramos |
| `lib/ranaria/engine.ts` | Estado, cámara, niebla, reglas, dibujo y bucle |
| `components/ranaria-game.tsx` | Canvas y ciclo de vida del motor |

No hay assets: todo se dibuja en el canvas.

Entrada en el registro:

| Campo | Valor |
| --- | --- |
| `initialStats` | `{ score: 0, rows: 0, fireflies: 0 }` |
| `hud` | Filas (`number`), Luciérnagas (`number`) |
| `controls` | `←` `↑` `↓` `→` saltar · `W` `A` `S` `D` saltar |

Generación del mundo:

| Elemento | Regla |
| --- | --- |
| Filas 0–2 | Hierba, sin luciérnagas |
| Tramo (desde la fila 3) | Carretera de 1 a 4 carriles (55 %) o río de 1 a 3 carriles (45 %); el número de carriles, uniforme |
| Tras cada tramo | 1 o 2 filas de hierba (50 % cada caso) |
| Carril | Plantilla al azar entre las de su tipo, sentido al azar, velocidad base entera al azar en su rango |
| Luciérnaga | En cada fila de hierba desde la 3, con probabilidad 30 %, en una columna al azar |
| Filas en memoria | Se generan hasta `cam + 20` y se descartan las que quedan por debajo de `cam − 2` |

Plantillas de carril (velocidad base en px/s):

| Tipo | Objeto | Longitud (px) | Cantidad | Velocidad base |
| --- | --- | --- | --- | --- |
| Carretera | coche | 40 | 3 | 50–110 |
| Carretera | furgoneta | 80 | 3 | 50–90 |
| Carretera | camión | 120 | 2 | 40–70 |
| Carretera | deportivo | 40 | 2 | 120–160 |
| Río | tronco corto | 80 | 4 | 50–90 |
| Río | tronco medio | 120 | 3 | 40–80 |
| Río | tronco largo | 160 | 3 | 30–60 |

Reglas del juego:

| Regla | Valor |
| --- | --- |
| Rana inicial | Fila 0, columna 10; `cam = 0` |
| Puntuación | `10 × filas + 25 × luciérnagas` |
| Filas | La fila más alta en la que la rana ha aterrizado viva |
| Dificultad | `floor(filas / 25)` |
| Velocidad de la niebla (filas/s) | `min(1, 0,35 + 0,05 × dificultad)` |
| Velocidad de un carril | `velocidad base × (1 + 0,1 × min(dificultad, 10))`, con la dificultad del momento en que se genera |
| Vidas | 1 |
| Fin de partida | Atropello, agua, arrastre fuera del canvas o niebla |
| Puntuación máxima | Se recorta a 10.000.000 |

Fin de partida:

| Causa | Condición |
| --- | --- |
| Atropello | En una carretera, el intervalo `[x + 6, x + 34]` de la rana se solapa con un vehículo de su fila |
| Agua | En un río, el centro `x + 20` de la rana no está sobre ningún tronco de su fila |
| Arrastre | El centro de la rana sale de `[0, 800]` |
| Niebla | `cam > fila de la rana + 0,5` (más de media casilla bajo el borde inferior) |

Convenciones:

- El motor cumple el contrato de `lib/asteroids/engine.ts`: `setPaused`, `destroy`, `onStats` solo al cambiar y `onGameOver` una vez.
- Las filas del mundo se numeran desde 0 hacia arriba. `cam` es la fila (con decimales) que coincide con el borde inferior del canvas: la fila `n` se dibuja en `y = 600 − (n − cam + 1) × 40`. `x` es el borde izquierdo de la rana en píxeles. `dt` tiene un máximo de 0,05 s.
- La niebla no avanza hasta la primera pulsación de una de las 8 teclas. Después, en cada fotograma, `cam` sube `velocidad de la niebla × dt`; y si la rana está más de 8 filas por encima de `cam`, `cam` sube hacia `fila − 8` a 10 filas/s como mucho.
- Antes de la primera pulsación, los carriles ya se mueven y el canvas muestra «PULSA UNA FLECHA O WASD».
- Cada carril es una cinta circular de 960 px (el canvas más 160 px ocultos), con sus objetos a distancias iguales (`960 / cantidad`), un desfase inicial al azar y reaparición por el lado contrario.
- Cada pulsación es un salto de 40 px, instantáneo. Se ignoran las repeticiones (`event.repeat`). Un salto que dejaría la rana fuera de `[0, 760]` en horizontal o por debajo de la fila 0 se ignora. Bajar está permitido.
- En el río la `x` de la rana es continua: el tronco la arrastra a su velocidad. Al saltar a una fila que no es de río, la `x` se ajusta a la columna más cercana (`round(x / 40) × 40`).
- Las colisiones se comprueban en cada fotograma, después de mover objetos, cámara y rana. Una fila nueva o una luciérnaga solo cuentan si la rana sobrevive al aterrizar.
- La luciérnaga se recoge al aterrizar en su casilla y desaparece.
- La niebla se dibuja como una franja magenta degradada sobre el borde inferior. Ni la niebla ni el resto del canvas muestran cifras.
- `Math.random` basta para el azar: cada partida es distinta.
- `W` `A` `S` `D` se leen por `event.code`, para que no dependan de la distribución del teclado.
- El motor no gestiona la tecla `P` e ignora las pulsaciones con `Ctrl`, `Meta` o `Alt`.
- `preventDefault` solo sobre las 8 teclas de salto y solo con la partida activa.
- Colores: rana `#00ff88`, hierba verde muy oscura, vehículos en magenta, amarillo y cian según la plantilla, troncos ámbar, agua azul oscuro, luciérnagas amarillas con halo.
- Al terminar, el motor dibuja la última escena sin texto, llama a `onStats` y después a `onGameOver`.
- El botón FIN abre el modal.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de componentes de cliente y de Cache Components.

1. Crear `lib/ranaria/world.ts` con las plantillas de carril y la generación de filas por tramos. Verificar: `npm run build` y `npm run lint` pasan.
2. Crear `lib/ranaria/engine.ts` con el bucle, la cámara, el dibujo de las filas visibles y el salto de la rana, todavía sin muertes. Verificar: `npm run build` y `npm run lint` pasan.
3. Completar el motor con colisiones, arrastre de los troncos, niebla, luciérnagas, dificultad y puntuación. Verificar: `npm run build` y `npm run lint` pasan.
4. Crear `components/ranaria-game.tsx` siguiendo `components/serpentina-game.tsx`. Verificar: `npm run build` pasa.
5. Añadir la entrada `ranaria` al registro. Verificar: `npm run build` y `npm run lint` pasan.
6. Añadir en `app/globals.css` la clase `.ranaria-canvas`, el límite de altura de la pantalla CRT y el aviso de teclado arriba, usando `/frontend-design`. Verificar: `npm run build` pasa.
7. Escribir la migración en `supabase/migrations/` y aplicarla con `apply_migration`. Verificar: `/juegos/ranaria` muestra el ranking vacío, se puede jugar una partida completa y guardarla, el canvas llena la pantalla sin deformarse y el aviso aparece arriba al emular un móvil.
8. Actualizar `CLAUDE.md` (estado del proyecto y sección «Juegos»). Verificar: `npm run build` y `npm run lint` pasan.

La migración va después del motor para que el catálogo nunca muestre «RANARIA» con el reproductor simulado.

---

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/juegos/ranaria` y `/juegos/ranaria/jugar` cargan, y «RANARIA» aparece en la biblioteca con la portada `cover-rana` y el texto largo nuevo.
- [ ] Al empezar, la rana está en la fila inferior, columna 10, sobre hierba; el canvas muestra el aviso de arranque y la niebla no avanza.
- [ ] Las filas 0 a 2 son de hierba; por encima se alternan tramos de carretera o río con 1 o 2 filas de hierba entre ellos, distintos en cada partida.
- [ ] Cada pulsación de las flechas o de `W` `A` `S` `D` hace un solo salto de 40 px; mantenerla pulsada no repite, y la página no hace scroll.
- [ ] `↓` en la fila 0 y los saltos laterales contra el borde no hacen nada.
- [ ] El primer salto hacia arriba deja Filas en 1 y la puntuación en 10; bajar y volver a subir no suma.
- [ ] Si tras saltar a la fila 1 la rana se queda quieta, la niebla la alcanza a los 4,3 s aproximadamente (1,5 filas a 0,35 filas/s) y termina la partida.
- [ ] Recoger una luciérnaga suma 25 y aumenta Luciérnagas en 1. Con 40 filas y 3 luciérnagas, la puntuación es 475.
- [ ] Al llegar a la fila 25, la niebla pasa a 0,40 filas/s; a la fila 125, a 0,60 filas/s, y los carriles generados desde entonces van a 1,5 veces su velocidad base.
- [ ] La niebla no pasa de 1 fila/s (desde la fila 325) y el factor de los carriles no pasa de 2 (desde la fila 250).
- [ ] La cámara sube con la rana: la rana nunca queda más de 9 filas por encima del borde inferior.
- [ ] Un vehículo que toca la rana termina la partida.
- [ ] Caer al agua termina la partida; sobre un tronco, la rana viaja con él y la partida termina si su centro sale del canvas.
- [ ] Al saltar de un tronco a la hierba, la rana queda alineada con una columna.
- [ ] El HUD muestra puntuación, filas y luciérnagas reales del motor, sin vidas.
- [ ] El canvas no dibuja puntuación, filas, luciérnagas recogidas, nivel ni GAME OVER propios.
- [ ] Al terminar la partida aparece el modal con la puntuación final igual a la del HUD.
- [ ] FIN abre el mismo modal y la partida queda congelada.
- [ ] «JUGAR DE NUEVO» reinicia HUD, canvas, mundo y estado del guardado.
- [ ] Guardar la puntuación crea una sola fila en `scores`, visible en `/juegos/ranaria` y en `/salon` sin recargar.
- [ ] Con 0 puntos (sin ningún salto hacia arriba) no se ofrece guardar.
- [ ] PAUSA y la tecla `P` congelan y reanudan el juego, sin saltos al reanudar y sin que avance la niebla.
- [ ] Al cambiar de pestaña o ventana, el juego se pausa solo.
- [ ] Pulsar `Espacio` después de usar el botón PAUSA no vuelve a activar el botón.
- [ ] Al salir a otra ruta y volver, la partida empieza de cero, sin modal abierto y sin ir más rápido.
- [ ] En un dispositivo táctil emulado se ve el aviso de teclado, en la parte superior de la pantalla.
- [ ] En una ventana de escritorio de 1280×900, el canvas se ve entero sin hacer scroll.
- [ ] Asteroids, Caída, Bloque Buster y Serpentina funcionan como antes.
- [ ] `references/` no se modifica.

---

## Decisiones tomadas y descartadas

- **Sí:** recuperar la entrada «RANARIA» con id, título, texto corto, categoría, color, portada, cifras y `sort_order = 7` originales, con `insert ... on conflict`, como se hizo con Serpentina. **Decisión del agente (pendiente de revisión):** evita una fila nueva y reutiliza una portada que ya encaja.
- **Sí:** cambiar el texto largo, que hablaba de nenúfares y tiempo, por uno que describe el ascenso. **Decisión del agente (pendiente de revisión):** es el único dato de catálogo que difiere entre variantes.
- **No:** llamarlo «FROGGER» ni copiar sus personajes o su tablero. Tampoco imitar otros juegos comerciales de ascenso infinito (personajes, arte, trenes, águila). **Decisión del agente (pendiente de revisión):** se toma el género, no un juego concreto.
- **Sí:** una sola vida y niebla que avanza. **No:** tiempo por rana. **Decisión del agente (pendiente de revisión):** la niebla da la presión del reloj sin interrumpir el ascenso, y una vida mantiene las partidas cortas.
- **Sí:** puntuación por fila más alta y por luciérnagas. **Decisión del agente (pendiente de revisión):** premia llegar lejos y arriesgar desvíos laterales; bajar no permite repetir puntos.
- **Sí:** dificultad cada 25 filas, con niebla hasta 1 fila/s y carriles hasta el doble de su velocidad base. **Decisión del agente (pendiente de revisión):** con 1 fila/s la rana aún gana terreno saltando, y el doble del carril más rápido (320 px/s) sigue siendo esquivable.
- **Sí:** generación por tramos con plantillas fijas y `Math.random`. **No:** semilla ni generación con garantías de paso. **Decisión del agente (pendiente de revisión):** coste bajo; los carriles circulares siempre acaban dejando paso.
- **Sí:** todo dibujado en el canvas, en neón. **No:** sprites. **Decisión del agente (pendiente de revisión):** coste bajo, sin licencias y coherente con Serpentina y la portada.
- **Sí:** salto instantáneo de una casilla por pulsación, sin repetición. **Decisión del agente (pendiente de revisión):** evita muertes por mantener una tecla.
- **Sí:** HUD con filas y luciérnagas, sin vidas. **Decisión del agente (pendiente de revisión):** como Serpentina, no hay vidas que mostrar.
- **Sí:** aviso táctil arriba, como en Bloque Buster, y pantalla CRT limitada a la altura de la ventana. **Decisión del agente (pendiente de revisión):** la rana y la niebla están en la mitad inferior.
- **Sí:** recortar la puntuación a 10.000.000. **Decisión del agente (pendiente de revisión):** en la práctica, 300 filas y 30 luciérnagas dan 3.750 puntos; el recorte es solo una salvaguarda.
- **No:** sonido. **Decisión del agente (pendiente de revisión):** queda para otro spec, como en los demás juegos.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Con `cacheComponents: true`, la ruta conserva el estado de React mientras los efectos se desmontan: HUD o modal quedan desfasados. | Se reinician junto con la partida; hay un criterio específico. |
| El doble montaje de efectos en desarrollo duplica bucles o listeners. | `destroy` cancela el `requestAnimationFrame` y retira los listeners. |
| Las teclas del juego hacen scroll o impiden escribir en el campo de nombre (`W`, `A`, `S`, `D`). | `preventDefault` solo con la partida activa. |
| El proyecto remoto de Supabase es único: con la migración aplicada y la rama sin fusionar, el código de `main` mostraría «RANARIA» simulada y permitiría guardar sus puntuaciones. | Aplicar la migración cerca del merge y borrar desde el panel las filas de prueba. |
| El azar genera un río con troncos muy separados justo cuando la niebla aprieta. | Las plantillas de río dejan huecos de 160 a 200 px; la cámara deja 8 filas de margen. Si hace falta, se ajustan las plantillas en `world.ts`. |
| La generación infinita acumula filas y la memoria crece. | Se descartan las filas por debajo de `cam − 2`. |
| Partidas con mundos distintos hacen el ranking menos comparable. | Riesgo aceptado: la semilla compartida queda fuera de alcance. |
| La tarjeta muestra un `best` de muestra (18.900) muy por encima de lo alcanzable. | Riesgo aceptado: las cifras de muestra no cambian. |
| Con pestañas en segundo plano, un `dt` grande haría saltar la niebla o los vehículos. | `dt` tiene un máximo de 0,05 s y la plataforma pausa al perder el foco. |

---

## Qué **no** está en este spec

- Sonido, obstáculos, trenes, enemigos, power-ups, semilla compartida y sprites.
- Controles táctiles y gamepad.
- Autenticación y protección contra trampas.
- Otros juegos.

Cada uno de estos puntos, si se aborda, tendrá su propio spec.
