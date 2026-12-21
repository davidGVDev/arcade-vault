// Skins de los juegos: identificadores, etiquetas y utilidades de contraste.
// Compartido entre cliente y servidor: sin React ni APIs del navegador.

export const SKIN_IDS = ["clasico", "neon", "retro"] as const;

export type SkinId = (typeof SKIN_IDS)[number];

export const SKINS: readonly { id: SkinId; label: string }[] = [
  { id: "clasico", label: "CLÁSICO" },
  { id: "neon", label: "NEÓN" },
  { id: "retro", label: "RETRO" },
];

/** La skin clásica conserva el aspecto original del juego. */
export const DEFAULT_SKIN: SkinId = "clasico";

/** Clave de `localStorage` con la skin elegida para un juego. */
export function skinStorageKey(gameId: string): string {
  return `av_skin_${gameId}`;
}

/** Cualquier valor desconocido (o ausente) vuelve a la skin por defecto. */
export function parseSkin(value: unknown): SkinId {
  return SKIN_IDS.includes(value as SkinId) ? (value as SkinId) : DEFAULT_SKIN;
}

// ── Contraste WCAG 2.x ────────────────────────────────────────────────────────

/** Convierte `#rgb` o `#rrggbb` en sus tres canales (0-255). */
export function parseHex(color: string): [number, number, number] {
  const hex = color.trim().replace(/^#/, "");
  const full =
    hex.length === 3
      ? hex
          .split("")
          .map((c) => c + c)
          .join("")
      : hex;
  if (!/^[0-9a-f]{6}$/i.test(full)) {
    throw new Error(`Color no válido: ${color}`);
  }
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ];
}

/** Luminancia relativa (0 = negro, 1 = blanco) de un color `#rgb` o `#rrggbb`. */
export function relativeLuminance(color: string): number {
  const [r, g, b] = parseHex(color).map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Ratio de contraste entre dos colores, de 1 (igual) a 21 (negro y blanco). */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
