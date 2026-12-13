"use client";

import { useState } from "react";
import Link from "next/link";
import { RankingStatus } from "@/components/ranking-status";
import type { Game } from "@/lib/games";
import type { ScoreRow } from "@/lib/scores";

// Hueco del podio cuando hay menos de tres puntuaciones.
const EMPTY = { name: "---", score: "---", date: "---" };

function podiumPlace(row: ScoreRow | undefined) {
  return row ? { ...row, score: row.score.toLocaleString("es-ES") } : EMPTY;
}

export function HallOfFame({
  games,
  rankings,
}: {
  games: Game[];
  /** Por id de juego; `null` si la lectura falló, ausente si no tiene ranking. */
  rankings: Record<string, ScoreRow[] | null>;
}) {
  const [tab, setTab] = useState(
    () => (games.find((g) => g.hasLeaderboard) ?? games[0]).id,
  );
  const game = games.find((g) => g.id === tab) ?? games[0];
  const ranking = rankings[game.id] ?? null;
  const rows = ranking ?? [];
  const [first, second, third] = [0, 1, 2].map((i) => podiumPlace(rows[i]));

  return (
    <>
      <div className="hall-tabs">
        {games.map((g) => (
          <button
            key={g.id}
            className={"chip" + (tab === g.id ? " active" : "")}
            onClick={() => setTab(g.id)}
          >
            {g.title}
          </button>
        ))}
      </div>

      <div className="podium">
        <div className="podium-slot silver">
          <div className="rank-num">02</div>
          <div className="name">{second.name}</div>
          <div className="score">{second.score}</div>
          <div className="date">{second.date}</div>
        </div>
        <div className="podium-slot gold">
          <div
            className="pixel"
            style={{ fontSize: 9, color: "var(--gold)", letterSpacing: "0.18em" }}
          >
            CAMPEÓN
          </div>
          <div className="rank-num" style={{ fontSize: 36, marginTop: 4 }}>
            01
          </div>
          <div className="name">{first.name}</div>
          <div className="score" style={{ fontSize: 20 }}>
            {first.score}
          </div>
          <div className="date">{first.date}</div>
        </div>
        <div className="podium-slot bronze">
          <div className="rank-num">03</div>
          <div className="name">{third.name}</div>
          <div className="score">{third.score}</div>
          <div className="date">{third.date}</div>
        </div>
      </div>

      <div className="hall-table">
        <div className="th">
          <div>RANGO</div>
          <div>JUGADOR</div>
          <div>PUNTUACIÓN</div>
          <div>FECHA</div>
        </div>
        <RankingStatus hasLeaderboard={game.hasLeaderboard} rows={ranking} />
        {rows.map((r, i) => (
          <div
            key={r.id}
            className={
              "tr" +
              (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "")
            }
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
            <div className="pl">{r.name}</div>
            <div className="sc">{r.score.toLocaleString("es-ES")}</div>
            <div className="dt">{r.date}</div>
          </div>
        ))}
      </div>

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/games" className="btn lg">
          VOLVER A LA BIBLIOTECA
        </Link>
      </div>
    </>
  );
}
