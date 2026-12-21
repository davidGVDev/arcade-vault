// Constantes y tipos del tablero de Ranaria.
// Sin React ni APIs del navegador.

// ── Cuadrícula ────────────────────────────────────────────────────────────────
export const COLS = 16;
export const ROWS = 14;
export const CELL = 40; // px
export const CANVAS_W = COLS * CELL; // 640, se escala con CSS
export const CANVAS_H = ROWS * CELL; // 560

// ── Filas (0 = arriba) ────────────────────────────────────────────────────────
export const ROW_HUD = 0;
export const ROW_NESTS = 1;
export const ROW_START = 13;
export const START_COL = 8;

export type Zone = "hud" | "nests" | "river" | "road" | "safe";

/** Zona de cada fila, de arriba abajo. */
export const ROW_ZONES: readonly Zone[] = [
  "hud",
  "nests",
  "river",
  "road",
  "road",
  "safe",
  "river",
  "river",
  "river",
  "safe",
  "road",
  "road",
  "road",
  "safe",
];

/** Columna izquierda de cada nido. */
export const NEST_COLS: readonly number[] = [1, 5, 9, 13];
export const NEST_WIDTH = 2; // celdas

// ── Carriles ──────────────────────────────────────────────────────────────────
/** Longitud de la cinta circular: el canvas más 160 px ocultos. */
export const BELT = CANVAS_W + 4 * CELL; // 800 px

// ── Reglas ────────────────────────────────────────────────────────────────────
export const START_LIVES = 3;
export const HOP_TIME = 0.12; // s

export const STEP_SCORE = 10;
export const NEST_SCORE = 50;
export const TIME_SCORE = 10; // × segundos restantes
export const ROUND_SCORE = 200;

export const BASE_TIME = 15; // s por rana en el nivel 1
export const MIN_TIME = 10; // s
export const SPEED_STEP = 0.15; // por nivel
export const MAX_SPEED_LEVEL = 8;

/** Ciclo de los nenúfares: a flote (parpadea al final) y hundido. */
export const PAD_UP_TIME = 3; // s
export const PAD_WARN_TIME = 0.5; // s, incluido en PAD_UP_TIME
export const PAD_DOWN_TIME = 1.5; // s

// ── Tipos ─────────────────────────────────────────────────────────────────────
export type Direction = "up" | "down" | "left" | "right";

export type VehicleKind = "coche" | "deportivo" | "moto" | "furgoneta" | "camion";
export type RaftKind = "tronco" | "nenufares";
export type EntityKind = VehicleKind | RaftKind;

export interface Entity {
  x: number; // borde izquierdo, en px
  width: number; // px
  /** Desfase del ciclo de inmersión, en s. Solo lo usan los nenúfares. */
  phase: number;
}

export interface Lane {
  row: number;
  kind: EntityKind;
  dir: 1 | -1; // 1 = hacia la derecha
  speed: number; // px/s
  entities: Entity[];
}

export interface Frog {
  x: number; // px; continua en el río
  row: number;
  /** Salto en curso; null si está posada. */
  hop: { fromX: number; fromRow: number; time: number } | null;
}
