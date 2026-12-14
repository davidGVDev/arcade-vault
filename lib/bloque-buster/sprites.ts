// Port de references/started-games/04-arkanoid/assets/spritesheet.js.
// Sprites de Petraheim: ver public/games/bloque-buster/CREDITS.md.

import type { BlockColor } from "./levels";

export interface Frame {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export const SPRITESHEET_SRC = "/games/bloque-buster/spritesheet.png";

export const PADDLE_SPRITE: Frame = { sx: 32, sy: 112, sw: 162, sh: 14 };
export const BALL_SPRITE: Frame = { sx: 32, sy: 32, sw: 16, sh: 16 };

const block = (sy: number): Frame => ({ sx: 32, sy, sw: 32, sh: 16 });

export const BLOCK_SPRITES: Record<BlockColor, Frame> = {
  gray: block(288),
  red: block(176),
  yellow: block(240),
  cyan: block(192),
  magenta: block(224),
  hotpink: block(256),
  green: block(208),
};

// Cada explosión son 4 fotogramas consecutivos de una misma fila.
const explosion = (sy: number): Frame[] =>
  [256, 288, 320, 352].map((sx) => ({ sx, sy, sw: 32, sh: 16 }));

export const EXPLOSION_FRAMES: Record<BlockColor, Frame[]> = {
  // El gris no tiene explosión propia: usa la del rojo, como el prototipo.
  gray: explosion(176),
  red: explosion(176),
  yellow: explosion(240),
  cyan: explosion(192),
  magenta: explosion(224),
  hotpink: explosion(256),
  green: explosion(208),
};

export const EXPLOSION_DURATION = 150; // ms
