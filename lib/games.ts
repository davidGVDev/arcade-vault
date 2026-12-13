export type GameColor = "cyan" | "magenta" | "yellow" | "green";
export type GameCategory = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";

export interface Game {
  /** Slug de la URL, p. ej. "bloque-buster" */
  id: string;
  title: string;
  /** Descripción corta de la tarjeta */
  short: string;
  /** Descripción del detalle */
  long: string;
  cat: GameCategory;
  /** Clase CSS existente: "cover-bricks", "cover-tetro", ... */
  cover: string;
  color: GameColor;
  best: number;
  /** Ya formateado: "12.4K" */
  plays: string;
  /** Solo los juegos con ranking guardan puntuaciones */
  hasLeaderboard: boolean;
}

export const CATS = ["TODOS", "ARCADE", "PUZZLE", "SHOOTER", "VERSUS"] as const;
