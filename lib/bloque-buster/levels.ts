// Port de references/started-games/04-arkanoid/levels.js.

export type BlockColor =
  | "gray"
  | "red"
  | "yellow"
  | "cyan"
  | "magenta"
  | "hotpink"
  | "green";

export interface LevelBlock {
  col: number;
  row: number;
  color: BlockColor;
}

export interface Level {
  speed: number; // multiplicador de la velocidad de la pelota
  blocks: LevelBlock[];
}

export const BLOCK_COLS = 10;
export const BLOCK_ROWS = 6;

/** Recorre la rejilla por filas y crea un bloque donde `colorAt` devuelve color. */
function grid(
  colorAt: (col: number, row: number) => BlockColor | null,
): LevelBlock[] {
  const blocks: LevelBlock[] = [];
  for (let row = 0; row < BLOCK_ROWS; row++) {
    for (let col = 0; col < BLOCK_COLS; col++) {
      const color = colorAt(col, row);
      if (color) blocks.push({ col, row, color });
    }
  }
  return blocks;
}

// 1: parrilla completa.
const FULL_COLORS: BlockColor[] = [
  "red",
  "yellow",
  "cyan",
  "magenta",
  "hotpink",
  "green",
];

// 2: pirámide.
const PYRAMID_COLORS: BlockColor[] = [
  "gray",
  "cyan",
  "hotpink",
  "yellow",
  "magenta",
  "green",
];
const PYRAMID_START = [4, 3, 2, 1, 0, 0];
const PYRAMID_END = [5, 6, 7, 8, 9, 9];

// 4: filas con huecos.
const GAP_COLORS: BlockColor[] = [
  "cyan",
  "magenta",
  "green",
  "yellow",
  "hotpink",
  "red",
];
const GAPS = [
  [2, 5, 8],
  [0, 4, 7, 9],
  [1, 3, 6],
  [2, 5, 8, 9],
  [0, 4, 7],
  [1, 3, 6, 9],
];

export const LEVELS: Level[] = [
  { speed: 1.0, blocks: grid((_, row) => FULL_COLORS[row]) },
  {
    speed: 1.1,
    blocks: grid((col, row) =>
      col >= PYRAMID_START[row] && col <= PYRAMID_END[row]
        ? PYRAMID_COLORS[row]
        : null,
    ),
  },
  // 3: tablero de ajedrez.
  {
    speed: 1.21,
    blocks: grid((col, row) =>
      (col + row) % 2 === 0 ? (row < 3 ? "yellow" : "magenta") : null,
    ),
  },
  {
    speed: 1.33,
    blocks: grid((col, row) =>
      GAPS[row].includes(col) ? null : GAP_COLORS[row],
    ),
  },
  // 5: marco y cruz.
  {
    speed: 1.46,
    blocks: grid((col, row) => {
      const isFrame = col === 0 || col === 9 || row === 0 || row === 5;
      const isCross = col === 4 || row === 2;
      if (!isFrame && !isCross) return null;
      return isCross && !isFrame ? "hotpink" : "cyan";
    }),
  },
];
