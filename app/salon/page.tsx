import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogError, CatalogLoading } from "@/components/catalog-status";
import { HallOfFame } from "@/components/hall-of-fame";
import { getGames, getTopScores } from "@/lib/queries";
import type { ScoreRow } from "@/lib/scores";

export const metadata: Metadata = {
  title: "Salón de la Fama · Arcade Vault",
  description: "Las mejores puntuaciones de cada juego de Arcade Vault.",
};

async function Hall() {
  const games = await getGames();

  // Sin juegos no hay pestañas que mostrar.
  if (!games.ok || games.data.length === 0) return <CatalogError />;

  // Un ranking por cada juego que lo tenga; `null` si su lectura falla.
  const entries = await Promise.all(
    games.data
      .filter((g) => g.hasLeaderboard)
      .map(async (g): Promise<[string, ScoreRow[] | null]> => {
        const ranking = await getTopScores(g.id, 12);
        return [g.id, ranking.ok ? ranking.data : null];
      }),
  );

  return (
    <HallOfFame games={games.data} rankings={Object.fromEntries(entries)} />
  );
}

export default function SalonPage() {
  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>
          LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA
        </p>
      </div>

      <Suspense fallback={<CatalogLoading />}>
        <Hall />
      </Suspense>
    </div>
  );
}
