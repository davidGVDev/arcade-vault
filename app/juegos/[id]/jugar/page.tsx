import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { GamePlayer } from "@/components/game-player";
import { GAMES } from "@/lib/games";

export function generateStaticParams() {
  return GAMES.map((g) => ({ id: g.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/juegos/[id]/jugar">): Promise<Metadata> {
  const { id } = await params;
  const game = GAMES.find((g) => g.id === id);
  return { title: game ? `Jugando ${game.title} · Arcade Vault` : "Arcade Vault" };
}

function Loading() {
  return (
    <div
      className="pixel neon-cyan"
      style={{ fontSize: 12, padding: 80, textAlign: "center" }}
    >
      CARGANDO_
    </div>
  );
}

export default function PlayPage({
  params,
}: PageProps<"/juegos/[id]/jugar">) {
  return (
    <Suspense fallback={<Loading />}>
      <Player params={params} />
    </Suspense>
  );
}

async function Player({
  params,
}: {
  params: PageProps<"/juegos/[id]/jugar">["params"];
}) {
  const { id } = await params;
  const game = GAMES.find((g) => g.id === id);
  if (!game) notFound();

  return <GamePlayer game={game} />;
}
