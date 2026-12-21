"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import {
  createRanariaGame,
  type RanariaGame,
  type RanariaStats,
} from "@/lib/ranaria/engine";
import { CANVAS_H, CANVAS_W } from "@/lib/ranaria/lanes";
import type { SkinId } from "@/lib/skins";

export function RanariaGameCanvas({
  paused,
  skin,
  onStats,
  onGameOver,
}: {
  paused: boolean;
  skin: SkinId;
  onStats: (stats: RanariaStats) => void;
  onGameOver: (finalScore: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<RanariaGame>(null);
  // Siempre ven los callbacks actuales sin recrear la partida.
  const emitStats = useEffectEvent(onStats);
  const emitGameOver = useEffectEvent(onGameOver);
  // La partida nace con la skin del momento; los cambios llegan por setSkin.
  const currentSkin = useEffectEvent(() => skin);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createRanariaGame(
      canvas,
      {
        onStats: (stats) => emitStats(stats),
        onGameOver: (finalScore) => emitGameOver(finalScore),
      },
      currentSkin(),
    );
    gameRef.current = game;
    return () => {
      game.destroy();
      gameRef.current = null;
    };
  }, []);

  // Declarados después del anterior: al montar, la partida ya existe.
  useEffect(() => {
    gameRef.current?.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    gameRef.current?.setSkin(skin);
  }, [skin]);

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
