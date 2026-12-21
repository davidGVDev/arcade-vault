// Paletas de Ranaria por skin. `Record<SkinId, …>` obliga a definir todas:
// si falta una, `tsc` falla.
import type { SkinId } from "@/lib/skins";
import type { VehicleKind } from "./lanes";

export type RanariaPalette = {
  // ── Terreno ─────────────────────────────────────────────────────────────────
  hud: string;
  road: string;
  /** Línea discontinua entre carriles (admite `rgba`) */
  roadLine: string;
  river: string;
  safe: string;
  safeDetail: string;
  reeds: string;
  nest: string;
  nestBorder: string;
  /** Decoración sobre el terreno (rejilla o scanlines); `null` = ninguna */
  backdrop: {
    kind: "grid" | "scanlines";
    color: string;
    alpha: number;
    /** Separación entre líneas, en píxeles lógicos */
    step: number;
  } | null;
  // ── Rana ────────────────────────────────────────────────────────────────────
  frog: string;
  /** Patas */
  frogDark: string;
  eye: string;
  pupil: string;
  // ── Río ─────────────────────────────────────────────────────────────────────
  log: string;
  logLine: string;
  pad: string;
  padLine: string;
  /** Contorno del nenúfar hundido (admite `rgba`) */
  padSunk: string;
  // ── Carretera ───────────────────────────────────────────────────────────────
  vehicles: Record<VehicleKind, string>;
  /** Cabina del camión; la caja usa `vehicles.camion` */
  truckCab: string;
  wheel: string;
  glass: string;
  // ── HUD del canvas ──────────────────────────────────────────────────────────
  text: string;
  timeOk: string;
  timeWarn: string;
  timeLow: string;
  // ── Trazo ───────────────────────────────────────────────────────────────────
  /** `square` dibuja todo con bloques, sin curvas */
  shape: "round" | "square";
  /** `shadowBlur` del resplandor; 0 = sin resplandor */
  glow: number;
};

export const RANARIA_SKINS: Record<SkinId, RanariaPalette> = {
  // Los colores originales del juego, sin cambios.
  clasico: {
    hud: "#0a0a0f",
    road: "#08080c",
    roadLine: "rgba(230, 233, 255, 0.18)",
    river: "#06143a",
    safe: "#0f2a1c",
    safeDetail: "#17402a",
    reeds: "#1d4a22",
    nest: "#0c3b2e",
    nestBorder: "#ffd23f",
    backdrop: null,
    frog: "#39ff88",
    frogDark: "#14a356",
    eye: "#ffffff",
    pupil: "#0a0a0f",
    log: "#9a5b2a",
    logLine: "#6d3d19",
    pad: "#2fbf71",
    padLine: "#1b7a47",
    padSunk: "rgba(47, 191, 113, 0.28)",
    vehicles: {
      coche: "#ff3b5c",
      deportivo: "#ffd23f",
      moto: "#ff4fd8",
      furgoneta: "#3fd0ff",
      camion: "#8c93b8",
    },
    truckCab: "#ff3b5c",
    wheel: "#c9cde6",
    glass: "#0a1a33",
    text: "#e6e9ff",
    timeOk: "#39ff88",
    timeWarn: "#ffd23f",
    timeLow: "#ff3b5c",
    shape: "round",
    glow: 0,
  },
  // Tokens de globals.css: rana verde, nidos amarillos y tráfico saturado. Los
  // troncos y nenúfares son oscuros con nervios brillantes para que la rana
  // resalte también encima de ellos.
  neon: {
    hud: "#05040d",
    road: "#07050f",
    roadLine: "rgba(255, 0, 110, 0.3)",
    river: "#040a2b",
    safe: "#04170f",
    safeDetail: "#08301f",
    reeds: "#063a2b",
    nest: "#14102e",
    nestBorder: "#f5ff00",
    backdrop: { kind: "grid", color: "#00f5ff", alpha: 0.08, step: 40 },
    frog: "#00ff88",
    frogDark: "#00c46a",
    eye: "#eafff5",
    pupil: "#05040d",
    log: "#8038e0",
    logLine: "#c79bff",
    pad: "#007c92",
    padLine: "#00f5ff",
    padSunk: "rgba(0, 245, 255, 0.2)",
    vehicles: {
      coche: "#ff006e",
      deportivo: "#f5ff00",
      moto: "#ff8a00",
      furgoneta: "#00f5ff",
      camion: "#7a86ff",
    },
    truckCab: "#ff006e",
    wheel: "#b9b4e6",
    glass: "#05040d",
    text: "#00f5ff",
    timeOk: "#00ff88",
    timeWarn: "#f5ff00",
    timeLow: "#ff006e",
    shape: "round",
    glow: 8,
  },
  // Monitor de fósforo: en verde lo que sostiene a la rana y en ámbar lo que
  // la atropella (y los nidos, la meta). Bloques sin curvas ni resplandor.
  retro: {
    hud: "#030c05",
    road: "#070803",
    roadLine: "rgba(255, 176, 0, 0.2)",
    river: "#03140a",
    safe: "#0a2a13",
    safeDetail: "#123d1e",
    reeds: "#133b1d",
    nest: "#1c1804",
    nestBorder: "#ffb000",
    backdrop: { kind: "scanlines", color: "#33ff66", alpha: 0.06, step: 4 },
    frog: "#d6ffdf",
    frogDark: "#7dff9a",
    eye: "#33dd5c",
    pupil: "#030c05",
    log: "#1a7a35",
    logLine: "#0c4a1d",
    pad: "#208a4a",
    padLine: "#0c4a1d",
    padSunk: "rgba(51, 221, 92, 0.22)",
    vehicles: {
      coche: "#ffb000",
      deportivo: "#ffe08a",
      moto: "#ff7a1a",
      furgoneta: "#d9a441",
      camion: "#b06a00",
    },
    truckCab: "#ffb000",
    wheel: "#8a6a2a",
    glass: "#070803",
    text: "#9dffb0",
    timeOk: "#33dd5c",
    timeWarn: "#ffb000",
    timeLow: "#ff7a1a",
    shape: "square",
    glow: 0,
  },
};
