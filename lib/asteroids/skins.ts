// Paletas de Asteroids por skin. `Record<SkinId, …>` obliga a definir todas:
// si falta una, `tsc` falla.
import type { SkinId } from "@/lib/skins";

export type AsteroidsPalette = {
  /** Fondo del espacio */
  background: string;
  /** Decoración de fondo (rejilla o scanlines); `null` = sin decoración */
  backdrop: {
    kind: "grid" | "scanlines";
    color: string;
    alpha: number;
    /** Separación entre líneas, en píxeles lógicos */
    step: number;
  } | null;
  ship: string;
  /** Llama del propulsor (admite `rgba`) */
  thrust: string;
  asteroid: string;
  bullet: string;
  bulletShape: "round" | "square";
  /** Chispas de las explosiones, en `#rrggbb`: el motor añade la transparencia */
  particle: string;
  powerUp: string;
  /** Texto dibujado en el canvas: el «3x» del power-up y su temporizador */
  text: string;
  /** Grosor del trazo de la nave y los asteroides */
  lineWidth: number;
  lineJoin: CanvasLineJoin;
  /** `shadowBlur` del resplandor; 0 = sin resplandor */
  glow: number;
};

export const ASTEROIDS_SKINS: Record<SkinId, AsteroidsPalette> = {
  // Los colores del port original, sin cambios.
  clasico: {
    background: "#000",
    backdrop: null,
    ship: "#fff",
    thrust: "rgba(255, 130, 0, 0.85)",
    asteroid: "#fff",
    bullet: "#fff",
    bulletShape: "round",
    particle: "#ffffff",
    powerUp: "#0ff",
    text: "#0ff",
    lineWidth: 1.5,
    lineJoin: "round",
    glow: 0,
  },
  // Tokens de globals.css: nave cian, rocas magenta, balas amarillas y
  // power-up verde, con un resplandor moderado y una rejilla casi invisible.
  neon: {
    background: "#05040d",
    backdrop: { kind: "grid", color: "#00f5ff", alpha: 0.1, step: 40 },
    ship: "#00f5ff",
    thrust: "rgba(245, 255, 0, 0.85)",
    asteroid: "#ff006e",
    bullet: "#f5ff00",
    bulletShape: "round",
    particle: "#ff006e",
    powerUp: "#00ff88",
    text: "#00ff88",
    lineWidth: 2,
    lineJoin: "round",
    glow: 8,
  },
  // Monitor de fósforo verde: cuatro tonos de verde más un ámbar para lo que
  // hay que ver de un vistazo (power-up, propulsor). Sin resplandor, esquinas
  // en punta, balas cuadradas y scanlines tenues.
  retro: {
    background: "#030c05",
    backdrop: { kind: "scanlines", color: "#33ff66", alpha: 0.08, step: 4 },
    ship: "#9dffb0",
    thrust: "rgba(255, 176, 0, 0.85)",
    asteroid: "#33dd5c",
    bullet: "#c8ffd4",
    bulletShape: "square",
    particle: "#33dd5c",
    powerUp: "#ffb000",
    text: "#ffb000",
    lineWidth: 2,
    lineJoin: "miter",
    glow: 0,
  },
};
