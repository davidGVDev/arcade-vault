// Juegos con motor propio. Los que no están aquí usan la simulación del
// reproductor.
import type { ComponentType } from "react";
import { AsteroidsGameCanvas } from "@/components/asteroids-game";
import { BloqueBusterGameCanvas } from "@/components/bloque-buster-game";
import { CaidaGameCanvas } from "@/components/caida-game";
import { SerpentinaGameCanvas } from "@/components/serpentina-game";

export type GameStats = { score: number } & Record<string, number>;

export interface GameCanvasProps {
  paused: boolean;
  onStats: (stats: GameStats) => void;
  onGameOver: (finalScore: number) => void;
}

export interface GameDefinition {
  Canvas: ComponentType<GameCanvasProps>;
  initialStats: GameStats;
  /** Estadísticas del HUD además de la puntuación */
  hud: { key: string; label: string; format: "number" | "hearts" | "padded" }[];
  /** Aviso de teclado en dispositivos táctiles */
  controls: { keys: string[]; label: string }[];
}

export const GAME_REGISTRY: Record<string, GameDefinition> = {
  asteroids: {
    Canvas: AsteroidsGameCanvas,
    initialStats: { score: 0, lives: 3, level: 1 },
    hud: [
      { key: "lives", label: "Vidas", format: "hearts" },
      { key: "level", label: "Nivel", format: "padded" },
    ],
    controls: [
      { keys: ["←", "→"], label: "girar" },
      { keys: ["↑"], label: "impulsar" },
      { keys: ["Espacio"], label: "disparar" },
    ],
  },
  caida: {
    Canvas: CaidaGameCanvas,
    initialStats: { score: 0, lives: 1, lines: 0, level: 1 },
    hud: [
      { key: "lives", label: "Vidas", format: "hearts" },
      { key: "lines", label: "Líneas", format: "number" },
      { key: "level", label: "Nivel", format: "padded" },
    ],
    controls: [
      { keys: ["←", "→"], label: "mover" },
      { keys: ["↑", "X"], label: "rotar" },
      { keys: ["↓"], label: "bajar" },
      { keys: ["Espacio"], label: "soltar" },
    ],
  },
  "bloque-buster": {
    Canvas: BloqueBusterGameCanvas,
    initialStats: { score: 0, lives: 3, level: 1 },
    hud: [
      { key: "lives", label: "Vidas", format: "hearts" },
      { key: "level", label: "Nivel", format: "padded" },
    ],
    controls: [{ keys: ["←", "→"], label: "mover" }],
  },
  serpentina: {
    Canvas: SerpentinaGameCanvas,
    initialStats: { score: 0, fruits: 0, level: 1 },
    hud: [
      { key: "fruits", label: "Frutas", format: "number" },
      { key: "level", label: "Nivel", format: "padded" },
    ],
    controls: [
      { keys: ["←", "↑", "↓", "→"], label: "mover" },
      { keys: ["W", "A", "S", "D"], label: "mover" },
    ],
  },
};
