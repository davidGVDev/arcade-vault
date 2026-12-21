// Juegos con motor propio. Los que no están aquí usan la simulación del
// reproductor.
import type { ComponentType } from "react";
import { AsteroidsGameCanvas } from "@/components/asteroids-game";
import { BloqueBusterGameCanvas } from "@/components/bloque-buster-game";
import { CaidaGameCanvas } from "@/components/caida-game";
import { RanariaGameCanvas } from "@/components/ranaria-game";
import { SerpentinaGameCanvas } from "@/components/serpentina-game";
import type { SkinId } from "@/lib/skins";

export type GameStats = { score: number } & Record<string, number>;

export interface GameCanvasProps {
  paused: boolean;
  /** Skin elegida; cambiarla no reinicia la partida */
  skin: SkinId;
  onStats: (stats: GameStats) => void;
  onGameOver: (finalScore: number) => void;
}

export interface GameDefinition {
  Canvas: ComponentType<GameCanvasProps>;
  /**
   * El motor tiene `lib/<juego>/skins.ts` con las 3 skins y `setSkin`. Solo
   * entonces el reproductor muestra el selector. Todo juego nuevo nace con `true`.
   */
  hasSkins: boolean;
  initialStats: GameStats;
  /** Estadísticas del HUD además de la puntuación */
  hud: { key: string; label: string; format: "number" | "hearts" | "padded" }[];
  /** Aviso de teclado en dispositivos táctiles */
  controls: { keys: string[]; label: string }[];
}

export const GAME_REGISTRY: Record<string, GameDefinition> = {
  asteroids: {
    Canvas: AsteroidsGameCanvas,
    hasSkins: true,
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
    hasSkins: false, // pendiente: lib/caida/skins.ts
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
    hasSkins: false, // pendiente: lib/bloque-buster/skins.ts
    initialStats: { score: 0, lives: 3, level: 1 },
    hud: [
      { key: "lives", label: "Vidas", format: "hearts" },
      { key: "level", label: "Nivel", format: "padded" },
    ],
    controls: [{ keys: ["←", "→"], label: "mover" }],
  },
  serpentina: {
    Canvas: SerpentinaGameCanvas,
    hasSkins: false, // pendiente: lib/serpentina/skins.ts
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
  ranaria: {
    Canvas: RanariaGameCanvas,
    hasSkins: false, // pendiente: lib/ranaria/skins.ts
    initialStats: { score: 0, lives: 3, level: 1 },
    hud: [
      { key: "lives", label: "Vidas", format: "hearts" },
      { key: "level", label: "Nivel", format: "padded" },
    ],
    controls: [{ keys: ["←", "↑", "↓", "→"], label: "saltar" }],
  },
};
