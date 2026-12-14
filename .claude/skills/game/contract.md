# Contrato técnico de un juego real

Lo que cumple todo juego integrado en Arcade Vault. Asteroids es la implementación de referencia: antes de redactar un spec, comprueba que las rutas siguen existiendo.

`<id>` es el slug del juego en `games` y en la URL.

## Motor: `lib/<id>/engine.ts`

Modelo: `lib/asteroids/engine.ts`.

```ts
export function create<Juego>Game(
  canvas: HTMLCanvasElement,
  callbacks: {
    onStats: (stats: <Juego>Stats) => void;
    onGameOver: (finalScore: number) => void;
  },
): { setPaused: (paused: boolean) => void; destroy: () => void };
```

- TypeScript sin React y sin dependencias nuevas.
- Todo el estado vive dentro de la función de creación. Sin variables de módulo mutables.
- No accede a `window` ni a `document` al importarse.
- `onStats` se llama al empezar y cuando cambia alguna estadística, nunca en cada fotograma.
- `onGameOver` se llama una sola vez por partida.
- Los listeners se registran al crear la partida. `destroy` los retira y cancela el `requestAnimationFrame`.
- `preventDefault` solo sobre las teclas del juego y solo con la partida activa.
- Al pausar se sueltan las teclas y no hay salto de tiempo al reanudar (`lastTime = null`). `dt` tiene un máximo.
- El canvas no dibuja puntuación, vidas, nivel ni GAME OVER: los muestra la plataforma. Sí puede dibujar información propia de la partida (p. ej. el temporizador de un power-up o la siguiente pieza).
- No sabe nada de Supabase.
- No expone `restart`: reiniciar es crear una partida nueva.

## Componente: `components/<id>-game.tsx`

Modelo: `components/asteroids-game.tsx`.

- Componente de cliente que monta el canvas con la resolución lógica.
- `useEffectEvent` para los callbacks.
- Un efecto con `[]` que crea la partida y llama a `destroy` al limpiar.
- Un segundo efecto, declarado después, que propaga `paused`.

## Registro de motores: `components/game-registry.tsx`

Sustituye las condiciones por `game.id` en `components/game-player.tsx`. Si todavía no existe, lo crea el primer spec de un juego nuevo y migra Asteroids.

```ts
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

`game-player.tsx` toma del registro el canvas, el HUD y el aviso de teclado, y aplica a cualquier juego registrado:

- Tecla `P` y pausa automática en `blur` y `visibilitychange`; reanudar es manual.
- «JUGAR DE NUEVO» remonta el canvas cambiando la `key`.
- Con Cache Components las rutas se ocultan sin desmontarse: un `useLayoutEffect` reinicia HUD, pausa, modal y guardado al limpiar.
- Los botones pierden el foco al usarse, para que `Espacio` no los reactive.

Los juegos sin entrada en el registro siguen con la simulación.

Las estadísticas de cada motor se declaran con `type`, no con `interface`: una `interface` no es asignable a `Record<string, number>`. Al crear el registro, `AsteroidsStats` pasa a ser un `type`.

## Leaderboard

No necesita código nuevo. Funciona con cualquier juego que tenga `has_leaderboard = true`:

| Pieza | Archivo |
| --- | --- |
| Guardado (Server Action `saveScore`) | `app/juegos/[id]/jugar/actions.ts` |
| Lectura (`getTopScores`) | `lib/queries.ts` |
| Validación (`validateScore`, `SCORE_LIMITS`) | `lib/scores.ts` |
| Permisos (RLS) | `supabase/migrations/` |

La puntuación es un entero entre 1 y 10.000.000, y el ranking ordena de mayor a menor. Un juego que puntúe de otra forma (tiempo, menor es mejor) exige otro spec para el ranking.

## Base de datos

- Migración `supabase/migrations/<versión>_juego_<id>.sql`: `update` si sustituye una entrada simulada, `insert` si es una fila nueva. Siempre con `has_leaderboard = true`.
- Se aplica con el MCP (`apply_migration`). El nombre del archivo usa la versión que registra el proyecto remoto.
- Si cambia el `id` de una fila, `scores.game_id` la referencia: una entrada simulada no tiene puntuaciones, pero compruébalo.
- `sort_order` es único.
- `lib/supabase/database.types.ts` se regenera solo si cambia el esquema.

## Estilos y assets

- En `app/globals.css`: clase `<id>-canvas` (modelo `.asteroids-canvas`) y `cover-<nombre>` si la portada es nueva. Se reutiliza `.keyboard-notice`.
- La interfaz se diseña con `/frontend-design`.
- Imágenes y sonidos en `public/games/<id>/`, cargados al crear la partida y liberados en `destroy`.

## Documentación

Actualizar `CLAUDE.md`: estado del proyecto y sección «Juegos».
