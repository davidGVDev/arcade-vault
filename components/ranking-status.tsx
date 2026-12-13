// Mensaje que ocupa el sitio del ranking cuando no hay filas que mostrar.
import { CatalogError } from "@/components/catalog-status";
import type { ScoreRow } from "@/lib/scores";

export function RankingStatus({
  hasLeaderboard,
  rows,
}: {
  hasLeaderboard: boolean;
  /** `null` si la lectura falló */
  rows: ScoreRow[] | null;
}) {
  if (hasLeaderboard && rows === null) return <CatalogError />;
  if (hasLeaderboard && rows && rows.length > 0) return null;

  return (
    <div className="catalog-status" role="status">
      <div className={"pixel " + (hasLeaderboard ? "neon-yellow" : "neon-cyan")}>
        {hasLeaderboard ? "SÉ EL PRIMERO EN PUNTUAR" : "RANKING PRÓXIMAMENTE"}
      </div>
    </div>
  );
}
