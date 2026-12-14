"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import {
  createBloqueBusterGame,
  type BloqueBusterGame,
  type BloqueBusterStats,
} from "@/lib/bloque-buster/engine";

export function BloqueBusterGameCanvas({
  paused,
  onStats,
  onGameOver,
}: {
  paused: boolean;
  onStats: (stats: BloqueBusterStats) => void;
  onGameOver: (finalScore: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<BloqueBusterGame>(null);
  // Siempre ven los callbacks actuales sin recrear la partida.
  const emitStats = useEffectEvent(onStats);
  const emitGameOver = useEffectEvent(onGameOver);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createBloqueBusterGame(canvas, {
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
      className="bloque-buster-canvas"
      width={800}
      height={600}
      aria-label="Juego Bloque Buster"
    />
  );
}
