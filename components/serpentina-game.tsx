"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import {
  createSerpentinaGame,
  type SerpentinaGame,
  type SerpentinaStats,
} from "@/lib/serpentina/engine";

export function SerpentinaGameCanvas({
  paused,
  onStats,
  onGameOver,
}: {
  paused: boolean;
  onStats: (stats: SerpentinaStats) => void;
  onGameOver: (finalScore: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<SerpentinaGame>(null);
  // Siempre ven los callbacks actuales sin recrear la partida.
  const emitStats = useEffectEvent(onStats);
  const emitGameOver = useEffectEvent(onGameOver);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createSerpentinaGame(canvas, {
      onStats: (stats) => emitStats(stats),
      onGameOver: (finalScore) => emitGameOver(finalScore),
    });
    gameRef.current = game;
    return () => {
      game.destroy();
      gameRef.current = null;
    };
  }, []);

  // Declarado después del anterior: al montar, la partida ya existe.
  useEffect(() => {
    gameRef.current?.setPaused(paused);
  }, [paused]);

  return (
    <canvas
      ref={canvasRef}
      className="serpentina-canvas"
      width={800}
      height={600}
      aria-label="Juego Serpentina"
    />
  );
}
