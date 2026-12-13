// Lecturas de Supabase. Solo servidor.
//
// Las consultas no se cachean: `connection()` las retrasa hasta la petición, así
// que el componente que las use debe ir dentro de <Suspense>.
import "server-only";

import { connection } from "next/server";

import type { Game, GameCategory, GameColor } from "./games";
import type { ScoreRow } from "./scores";
import type { Tables } from "./supabase/database.types";
import { createClient } from "./supabase/server";

type Result<T> = { ok: true; data: T } | { ok: false };

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

function toGame(row: Tables<"games">): Game {
  return {
    id: row.id,
    title: row.title,
    short: row.short,
    long: row.long,
    // Las restricciones `check` de la tabla garantizan estos dos valores.
    cat: row.cat as GameCategory,
    cover: row.cover,
    color: row.color as GameColor,
    best: row.best,
    plays: row.plays,
    hasLeaderboard: row.has_leaderboard,
  };
}

/** Catálogo completo, en el orden de `sort_order`. */
export async function getGames(): Promise<Result<Game[]>> {
  await connection();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("games")
      .select("*")
      .order("sort_order");
    if (error) throw error;

    return { ok: true, data: data.map(toGame) };
  } catch (error) {
    console.error("No se pudo leer el catálogo:", error);
    return { ok: false };
  }
}

/** Un juego por su slug; `data` es `null` si no existe. */
export async function getGame(id: string): Promise<Result<Game | null>> {
  await connection();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("games")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;

    return { ok: true, data: data ? toGame(data) : null };
  } catch (error) {
    console.error(`No se pudo leer el juego "${id}":`, error);
    return { ok: false };
  }
}

/** Mejores puntuaciones de un juego; a igual puntuación, primero la más antigua. */
export async function getTopScores(
  gameId: string,
  limit: number,
): Promise<Result<ScoreRow[]>> {
  await connection();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("scores")
      .select("id, name, score, created_at")
      .eq("game_id", gameId)
      .order("score", { ascending: false })
      .order("created_at")
      .limit(limit);
    if (error) throw error;

    return {
      ok: true,
      data: data.map((row, i) => ({
        id: row.id,
        rank: i + 1,
        name: row.name,
        score: row.score,
        date: dateFormat.format(new Date(row.created_at)),
      })),
    };
  } catch (error) {
    console.error(`No se pudo leer el ranking de "${gameId}":`, error);
    return { ok: false };
  }
}
