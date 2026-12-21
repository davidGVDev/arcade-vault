"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import {
  createRanariaGame,
  type RanariaGame,
  type RanariaStats,
} from "@/lib/ranaria/engine";
import { CANVAS_H, CANVAS_W } from "@/lib/ranaria/lanes";

export function RanariaGameCanvas({
  paused,
  onStats,
  onGameOver,
}: {
  paused: boolean;
  onStats: (stats: RanariaStats) => void;
  onGameOver: (finalScore: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<RanariaGame>(null);
  // Siempre ven los callbacks actuales sin recrear la partida.
  const emitStats = useEffectEvent(onStats);
  const emitGameOver = useEffectEvent(onGameOver);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createRanariaGame(canvas, {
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
      className="ranaria-canvas"
      width={CANVAS_W}
      height={CANVAS_H}
      aria-label="Juego Ranaria"
    />
  );
}
