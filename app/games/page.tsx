import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogError, CatalogLoading } from "@/components/catalog-status";
import { Library } from "@/components/library";
import { getGames } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Biblioteca de juegos · Arcade Vault",
  description: "Explora, busca y filtra todos los juegos disponibles en Arcade Vault.",
};

async function Catalog() {
  const games = await getGames();

  return games.ok ? <Library games={games.data} /> : <CatalogError />;
}

export default function GamesPage() {
  return (
    <div className="fade-in">
      <section className="av-hero">
        <h1 className="flicker">ARCADE VAULT</h1>
        <div className="sub">
          INSERTA UNA MONEDA PARA JUGAR <span className="blink">_</span>
        </div>
      </section>

      <Suspense fallback={<CatalogLoading />}>
        <Catalog />
      </Suspense>
    </div>
  );
}
