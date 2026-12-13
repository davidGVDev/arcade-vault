"use server";

import { revalidatePath } from "next/cache";

import { normalizeName, validateScore } from "@/lib/scores";
import { createClient } from "@/lib/supabase/server";

type SaveScoreResult = { ok: true } | { ok: false; error: string };

const SAVE_FAILED = "NO SE PUDO GUARDAR. INTÉNTALO DE NUEVO";

export async function saveScore(input: {
  gameId: string;
  name: string;
  score: number;
}): Promise<SaveScoreResult> {
  // Las Server Actions son endpoints públicos: se revalida siempre en servidor.
  const data = {
    gameId: String(input?.gameId ?? ""),
    name: normalizeName(String(input?.name ?? "")),
    score: Number(input?.score),
  };

  const invalid = validateScore(data);
  if (invalid) return { ok: false, error: invalid };

  try {
    const supabase = await createClient();
    // La base de datos rechaza (RLS) los juegos sin ranking.
    const { error } = await supabase.from("scores").insert({
      game_id: data.gameId,
      name: data.name,
      score: data.score,
    });
    if (error) throw error;
  } catch (error) {
    console.error(`No se pudo guardar la puntuación de "${data.gameId}":`, error);
    return { ok: false, error: SAVE_FAILED };
  }

  revalidatePath(`/juegos/${data.gameId}`);
  revalidatePath("/salon");

  return { ok: true };
}
