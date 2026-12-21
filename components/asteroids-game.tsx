"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import {
  createAsteroidsGame,
  type AsteroidsGame,
  type AsteroidsStats,
} from "@/lib/asteroids/engine";
import type { SkinId } from "@/lib/skins";

export function AsteroidsGameCanvas({
  paused,
  skin,
  onStats,
  onGameOver,
}: {
  paused: boolean;
  skin: SkinId;
  onStats: (stats: AsteroidsStats) => void;
  onGameOver: (finalScore: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<AsteroidsGame>(null);
  // Siempre ven los callbacks actuales sin recrear la partida.
  const emitStats = useEffectEvent(onStats);
  const emitGameOver = useEffectEvent(onGameOver);
  // La partida nace con la skin del momento; los cambios llegan por setSkin.
  const currentSkin = useEffectEvent(() => skin);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = createAsteroidsGame(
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
      className="asteroids-canvas"
      width={800}
      height={600}
      aria-label="Juego Asteroids"
    />
  );
}
