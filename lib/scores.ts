export interface ScoreRow {
  id: number;
  rank: number;
  name: string;
  score: number;
  /** Formato "dd/mm/aaaa" */
  date: string;
}

export const SCORE_LIMITS = { name: 10, score: 10_000_000 } as const;

/** Nombre tal como se guarda: sin espacios en los extremos, en mayúsculas y recortado. */
export function normalizeName(raw: string): string {
  // Se recorta por caracteres, como los cuenta la base de datos, y se vuelve a
  // limpiar por si el corte deja un espacio al final.
  return Array.from(raw.trim().toUpperCase())
    .slice(0, SCORE_LIMITS.name)
    .join("")
    .trim();
}

/**
 * Única definición de las reglas de una puntuación; se usa en cliente y en servidor.
 * Devuelve el mensaje de error, o `null` si es válida.
 */
export function validateScore({
  gameId,
  name,
  score,
}: {
  gameId: string;
  name: string;
  score: number;
}): string | null {
  if (!gameId) return "FALTA EL JUEGO";

  const length = Array.from(name.trim()).length;
  if (length === 0) return "ESCRIBE TU NOMBRE";
  if (length > SCORE_LIMITS.name) {
    return `EL NOMBRE ADMITE ${SCORE_LIMITS.name} CARACTERES COMO MÁXIMO`;
  }

  if (!Number.isInteger(score) || score < 1 || score > SCORE_LIMITS.score) {
    return "PUNTUACIÓN NO VÁLIDA";
  }

  return null;
}
