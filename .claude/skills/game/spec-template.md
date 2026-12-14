# Plantilla del spec de un juego

Es la forma que debe tener el spec, no un texto para copiar sin pensar. Sustituye los huecos `<...>`, elimina lo que no aplique y añade lo propio del juego. Las notas en *cursiva* no van en el spec.

---

# SPEC <NN> — Juego <TÍTULO>

> **Estado:** Borrador
> **Depende de:** SPEC 05 (juego Asteroids), SPEC 06 (tabla de juegos y leaderboard)
> **Fecha:** <AAAA-MM-DD>
> **Objetivo:** <una sola frase: portar o crear el juego, hacerlo jugable en `/juegos/<id>/jugar` y guardar sus puntuaciones>.

---

## Por qué existe este spec

<Origen del juego (carpeta de referencia o diseño original) y qué entrada simulada sustituye, si sustituye alguna.>

---

## Alcance

**Dentro:**

- Entrada `<id>` en la tabla `games` con `has_leaderboard = true` <sustituyendo a `<id anterior>` | como fila nueva>.
- Motor en `lib/<id>/engine.ts` y componente `components/<id>-game.tsx`.
- *Solo si no existe el registro:* registro de motores en `components/game-registry.tsx`, con Asteroids migrado sin cambios de comportamiento.
- <Mecánicas, puntuación, niveles y condiciones de fin de partida.>
- HUD de la plataforma con <estadísticas>.
- Modal de fin de partida de la plataforma, con guardado de la puntuación en el leaderboard.
- Ranking en `/juegos/<id>` y en `/salon`.
- PAUSA (botón y tecla `P`), FIN, «JUGAR DE NUEVO» y pausa automática al perder el foco.
- Controles de teclado: <teclas>.
- Aviso de que se necesita teclado en dispositivos táctiles.
- Canvas de <ancho>×<alto> escalado a la pantalla CRT.
- <Sonido y assets, si entran.>
- Ajustes de interfaz diseñados con la skill `/frontend-design`.

**Fuera de alcance (para specs futuros):**

- Controles táctiles y gamepad.
- Autenticación y medidas contra trampas.
- Tests automatizados.
- <Lo que se descartó en las preguntas.>

---

## Modelo de datos

No cambia el esquema. Cambia una fila de `games`:

```sql
-- <update de la entrada sustituida | insert de la fila nueva>
```

Interfaz del motor:

```ts
// lib/<id>/engine.ts
export type <Juego>Stats = {
  score: number;
  // <resto de estadísticas>
};
```

*Añade `create<Juego>Game` y sus tipos según el contrato. Si el spec crea el registro, incluye sus tipos.*

Convenciones:

- <Coordenadas, unidades, tamaño de rejilla y constantes relevantes.>
- El motor cumple el contrato de `lib/asteroids/engine.ts`: `setPaused`, `destroy`, `onStats` solo al cambiar y `onGameOver` una vez.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de componentes de cliente y de Cache Components.

*El primer paso es solo para el spec que crea el registro.*

1. Crear `components/game-registry.tsx` y hacer que `components/game-player.tsx` lo use en lugar de `isAsteroids`, con Asteroids como única entrada. Verificar: `npm run build` y `npm run lint` pasan y Asteroids se juega, pausa, reinicia y guarda como antes.
2. Escribir la migración del catálogo en `supabase/migrations/` y aplicarla con `apply_migration`. Verificar: `/juegos/<id>` muestra «<TÍTULO>» con el ranking vacío.
3. Crear `lib/<id>/engine.ts`. Verificar: `npm run build` y `npm run lint` pasan.
4. Crear `components/<id>-game.tsx`. Verificar: `npm run build` pasa.
5. Añadir la entrada `<id>` al registro. Verificar: se puede jugar una partida completa y guardar la puntuación.
6. Añadir los estilos en `app/globals.css` usando `/frontend-design`. Verificar: el canvas llena la pantalla CRT sin deformarse y el aviso aparece al emular un móvil.
7. Actualizar `CLAUDE.md`. Verificar: `npm run build` y `npm run lint` pasan.

*Si el motor es grande, divide el paso 3 en pasos que se puedan revisar por separado.*

---

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/juegos/<id>` y `/juegos/<id>/jugar` cargan. *Si se sustituye un id:* `/juegos/<id anterior>` responde con la página de no encontrado.
- [ ] Los controles funcionan sin que la página haga scroll durante la partida.
- [ ] <Un criterio por cada regla de puntuación y mecánica, con cifras concretas.>
- [ ] El HUD muestra <estadísticas> reales del motor.
- [ ] El canvas no dibuja puntuación, vidas, nivel ni GAME OVER propios.
- [ ] Al terminar la partida aparece el modal con la puntuación final igual a la del HUD.
- [ ] FIN abre el mismo modal y la partida queda congelada.
- [ ] «JUGAR DE NUEVO» reinicia HUD, canvas y estado del guardado.
- [ ] Guardar la puntuación crea una sola fila en `scores`, visible en `/juegos/<id>` y en `/salon` sin recargar.
- [ ] Con 0 puntos no se ofrece guardar.
- [ ] PAUSA y la tecla `P` congelan y reanudan el juego.
- [ ] Al cambiar de pestaña o ventana, el juego se pausa solo.
- [ ] Pulsar `Espacio` después de usar el botón PAUSA no vuelve a activar el botón.
- [ ] Al salir a otra ruta y volver, la partida empieza de cero, sin modal abierto y sin ir más rápido.
- [ ] En un dispositivo táctil emulado se ve el aviso de teclado.
- [ ] Asteroids y los juegos simulados funcionan como antes.
- [ ] `references/` no se modifica.

---

## Decisiones tomadas y descartadas

- <Sí / No: decisión, con su motivo. Incluye la de sustituir o crear la entrada del catálogo.>

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Con `cacheComponents: true`, la ruta conserva el estado de React mientras los efectos se desmontan: HUD o modal quedan desfasados. | Se reinician junto con la partida; hay un criterio específico. |
| El doble montaje de efectos en desarrollo duplica bucles o listeners. | `destroy` cancela el `requestAnimationFrame` y retira los listeners. |
| Las teclas del juego hacen scroll, activan botones o bloquean el campo de nombre. | `preventDefault` solo con la partida activa. |
| <Riesgos propios del juego.> | <Mitigación.> |

---

## Qué **no** está en este spec

- <Repetición breve de lo que queda fuera.>

Cada uno de estos puntos, si se aborda, tendrá su propio spec.
