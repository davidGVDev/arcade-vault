import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogError, CatalogLoading } from "@/components/catalog-status";
import { HallOfFame } from "@/components/hall-of-fame";
import { getGames } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Salón de la Fama · Arcade Vault",
  description: "Las mejores puntuaciones de cada juego de Arcade Vault.",
};

async function Hall() {
  const games = await getGames();

  // Sin juegos no hay pestañas que mostrar.
  return games.ok && games.data.length > 0 ? (
    <HallOfFame games={games.data} />
  ) : (
    <CatalogError />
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
