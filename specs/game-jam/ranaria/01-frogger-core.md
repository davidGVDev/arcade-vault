# SPEC — RANARIA: integración core del juego

> **Estado:** Aprobado
> **Depende de:** 06-leaderboard-y-tabla-de-juegos
> **Fecha:** 2026-05-20 (adaptado al proyecto el 2026-12-21)
> **Objetivo:** Integrar RANARIA, un juego original de cruce de carriles (canvas puro, construido desde cero), como juego jugable en Arcade Vault con ID `ranaria`, conectando puntuación, vidas, nivel y game over con la plataforma.

---

## Scope

**In:**

- Fila `ranaria` en la tabla `games` de Supabase.
- Motor en `lib/ranaria/`, componente `components/ranaria-game.tsx` y entrada en `components/game-registry.tsx`.
- Cuadrícula de 16 columnas × 14 filas de 40 × 40 px (canvas de 640 × 560), con tablero propio (ver «Tablero»).
- Entidades de carretera: vehículos de 1 a 3 celdas, con velocidad y dirección por carril, en bucle continuo; el choque es letal.
- Entidades de río: troncos de 2 a 4 celdas y grupos de 2 a 3 nenúfares flotantes. La rana solo sobrevive si está sobre un tronco o un nenúfar a flote. Los nenúfares se hunden periódicamente.
- Rana: saltos de 1 celda en 4 direcciones con animación de 120 ms. No puede salir por los laterales.
- Metas: 4 nidos de 2 columnas en la fila superior. Un nido ocupado no se reutiliza en la ronda. Al llenar los 4 empieza la ronda siguiente.
- Muerte por: (a) choque con vehículo, (b) caída al agua, (c) hundirse el nenúfar bajo la rana, (d) salir por los laterales arrastrada por el río, (e) agotar el temporizador.
- 3 vidas. La partida termina al perder la tercera.
- Puntuación: +10 por cada fila avanzada por primera vez; +50 al ocupar un nido más `10 × floor(segundos restantes)`; +200 al completar la ronda.
- Temporizador de 15 s por rana, menor en rondas altas.
- HUD dentro del canvas (puntuación arriba a la izquierda, nivel en el centro, ranas de vida a la derecha y barra de tiempo, todo en la fila 0), además del HUD de la plataforma.
- La pausa congela la lógica y sigue dibujando.
- Controles: flechas. El motor retira sus listeners en `destroy`.

**Fuera de alcance:**

- Sprites bitmap: todo se dibuja con primitivas de canvas.
- Skins y controles táctiles: se añaden después con `skin-designer` y `mobile-porter`.
- Animaciones de muerte elaboradas y power-ups.
- Autenticación, realtime y componente de canvas genérico.

---

## Data model

No cambia el esquema. Migración en `supabase/migrations/`, aplicada con `apply_migration`:

```sql
insert into public.games
  (id, title, short, long, cat, cover, color, best, plays, has_leaderboard, sort_order)
values
  ('ranaria', 'RANARIA',
   'Cruza la carretera y el río sin convertirte en papilla.',
   'Guía a tu rana entre coches a toda velocidad, troncos a la deriva y nenúfares que se hunden. Llena los cuatro nidos para completar la ronda; cada nivel acelera el tráfico y acorta el tiempo. Tres vidas y mucho asfalto por delante.',
   'ARCADE', 'cover-rana', 'green', 18900, '6.4K', true, 7)
on conflict (id) do update
  set short = excluded.short, long = excluded.long, has_leaderboard = excluded.has_leaderboard;
```

El `on conflict` es necesario porque en una base nueva la primera migración ya inserta `ranaria`. La portada `cover-rana` ya existe.

### Contrato del motor

El mismo que `lib/serpentina/engine.ts`: `createRanariaGame(canvas, { onStats, onGameOver })` devuelve `{ setPaused, destroy }`. `onStats` recibe `{ score, lives, level }` solo cuando cambia. Al perder la última vida se llama `onStats` con `lives: 0` y después `onGameOver` una sola vez.

### Tablero

| Fila | Zona |
| --- | --- |
| 0 | HUD del canvas (no jugable) |
| 1 | Nidos en las columnas 1–2, 5–6, 9–10 y 13–14; juncos en el resto |
| 2 | Río |
| 3–4 | Carretera |
| 5 | Isla (segura) |
| 6–8 | Río |
| 9 | Isla (segura) |
| 10–12 | Carretera |
| 13 | Salida (segura); la rana empieza en la columna 8 |

| Fila | Sentido | Objeto | Longitud (celdas) | Cantidad | Velocidad base (px/s) |
| --- | --- | --- | --- | --- | --- |
| 2 | ← | tronco | 4 | 3 | 70 |
| 3 | ← | moto | 1 | 3 | 150 |
| 4 | → | furgoneta | 2 | 2 | 130 |
| 6 | → | tronco | 4 | 3 | 100 |
| 7 | ← | nenúfares | 3 | 3 | 80 |
| 8 | → | tronco | 3 | 3 | 60 |
| 10 | ← | deportivo | 1 | 2 | 180 |
| 11 | → | camión | 3 | 2 | 100 |
| 12 | ← | coche | 1 | 3 | 90 |

Cada carril es una cinta circular de 800 px (el canvas más 160 px ocultos), con los objetos a distancias iguales.

### Ajustes de juego

- Velocidad: `base × (1 + 0,15 × (min(nivel, 8) − 1))`.
- Tiempo por rana: `max(10, 15 − (nivel − 1))` segundos.
- Nenúfares: 3 s a flote (parpadean los últimos 0,5 s) y 1,5 s hundidos, con desfase por grupo.
- Durante el salto, el choque se comprueba contra la fila de origen en la primera mitad y contra la de destino en la segunda. El agua y los nidos se resuelven al aterrizar.
- Se guarda como máximo una pulsación durante un salto. `event.repeat` se ignora.
- En el río la posición horizontal es continua; al salir del río se ajusta a la columna más cercana.
- El tiempo no corre hasta la primera pulsación.

---

## Implementation plan

1. **Alta en Supabase:** escribir y aplicar la migración. Verificación: la fila `ranaria` existe y la tarjeta aparece en `/games`.
2. **Constantes y tipos** en `lib/ranaria/lanes.ts`.
3. **Carriles:** construirlos por nivel a partir de la tabla.
4. **Bucle principal** en `lib/ranaria/engine.ts`: `update`, `draw` y entrada de teclado.
5. **Colisiones y soporte:** carretera, río y nidos.
6. **Ronda completada:** vaciar nidos, subir de nivel y reconstruir carriles.
7. **Muerte:** restar vida, reaparecer o terminar la partida.
8. **Integración:** `components/ranaria-game.tsx` (siguiendo `serpentina-game.tsx`), entrada en el registro (`hasSkins: false`, HUD de Vidas y Nivel) y estilos en `app/globals.css`. Se usa la ruta `/juegos/ranaria/jugar` y el modal y guardado existentes.
9. **Verificación final:** `npm run lint` y `npm run build`, y actualizar `CLAUDE.md`.

Antes de escribir código, leer las guías relevantes de `node_modules/next/dist/docs/`.

---

## Acceptance criteria

- [ ] La fila `ranaria` existe en `games` con los valores del data model.
- [ ] La tarjeta aparece en `/games` con portada `cover-rana` y color `green`.
- [ ] `/juegos/ranaria/jugar` carga sin errores.
- [ ] El canvas (640 × 560) distingue carretera, río, islas y nidos.
- [ ] La rana aparece en la columna 8 de la salida.
- [ ] Cada pulsación salta una celda en 120 ms, sin salir por los laterales ni hacer scroll.
- [ ] Vehículos, troncos y nenúfares se mueven en bucle; los nenúfares se hunden según el ciclo.
- [ ] La rana muere por choque, agua, nenúfar hundido, borde, juncos, nido ocupado o tiempo.
- [ ] Al morir con vidas restantes reaparece en la salida.
- [ ] Un nido libre queda marcado y suma el bonus.
- [ ] Al llenar los 4 nidos sube el nivel, aumenta la velocidad y baja el tiempo.
- [ ] El HUD del canvas y el de la plataforma muestran los mismos valores.
- [ ] PAUSA y `P` congelan el juego; el motor no gestiona `P` ni `Esc`.
- [ ] Con 0 vidas aparece el modal; la puntuación se guarda una sola vez y se ve en `/juegos/ranaria` y `/salon`.
- [ ] «JUGAR DE NUEVO» reinicia la partida desde cero.
- [ ] `npm run lint` y `npm run build` pasan y ninguna ruta existente devuelve 500.

---

## Decisions

- **Juego original**, no una copia: nombre, textos, aspecto y tablero propios, dentro del mismo género.
- **Primitivas de canvas** sin imágenes.
- **Cuadrícula discreta** con salto de 120 ms.
- **Doble HUD:** el canvas conserva su HUD y la plataforma muestra los mismos valores.
- **3 vidas**, temporizador por rana y nenúfares que se hunden.
- **Arquitectura de la app:** motor sin React, registro, ruta genérica, modal y `saveScore` existentes (el nombre sale de la sesión), en lugar de una play-page propia.
- **Velocidades en px/s**, con tope en el nivel 8 y tiempo mínimo de 10 s.

## Riesgos

- Supabase es un único proyecto remoto: hasta que la rama se fusione, `main` muestra «RANARIA» con el reproductor simulado y permite guardar esas puntuaciones.
