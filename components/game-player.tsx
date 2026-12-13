"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { saveScore } from "@/app/juegos/[id]/jugar/actions";
import { AsteroidsGameCanvas } from "@/components/asteroids-game";
import { useSession } from "@/components/session-provider";
import type { Game } from "@/lib/games";
import { normalizeName, SCORE_LIMITS } from "@/lib/scores";

interface Run {
  score: number;
  lives: number;
  level: number;
}

const INITIAL_RUN: Run = { score: 0, lives: 3, level: 1 };

type SaveState =
  | { status: "idle" | "saving" | "saved" }
  | { status: "error"; message: string };

const IDLE: SaveState = { status: "idle" };

export function GamePlayer({ game }: { game: Game }) {
  const { user } = useSession();
  // Asteroids tiene motor propio; el resto de juegos sigue con la simulación.
  const isAsteroids = game.id === "asteroids";
  const [run, setRun] = useState<Run>(INITIAL_RUN);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [save, setSave] = useState<SaveState>(IDLE);
  // Identifica la partida: una respuesta que llega tarde no afecta a la siguiente.
  const matchRef = useRef(0);
  // Bloquea envíos repetidos antes de que React deshabilite el botón.
  const savingRef = useRef(false);
  // Cambiar la key del canvas lo remonta y crea una partida nueva.
  const [match, setMatch] = useState(0);
  // null = sin editar: se usa el nombre de la sesión (que carga tras montar) o INVITADO
  const [nameEdit, setNameEdit] = useState<string | null>(null);
  const name = nameEdit ?? (normalizeName(user?.name ?? "") || "INVITADO");
  const canSave = game.hasLeaderboard && run.score > 0;

  // Puntuación simulada: solo corre en el cliente, dentro del efecto.
  useEffect(() => {
    if (isAsteroids || over || paused) return;
    const t = setInterval(() => {
      setRun((r) => {
        const score = r.score + Math.floor(10 + Math.random() * 90);
        const levelUp = score % 2500 < 100 && r.score % 2500 >= 100;
        return { ...r, score, level: levelUp ? r.level + 1 : r.level };
      });
    }, 220);
    return () => clearInterval(t);
  }, [isAsteroids, over, paused]);

  // Tecla P y pausa automática al perder el foco. Reanudar es siempre manual.
  useEffect(() => {
    if (!isAsteroids || over) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      // Con modificadores es un atajo del navegador (Ctrl+P imprime).
      if (e.code !== "KeyP" || e.repeat) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      setPaused((p) => !p);
    };
    const pause = () => setPaused(true);
    const handleVisibility = () => {
      if (document.hidden) pause();
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [isAsteroids, over]);

  const restart = () => {
    setRun(INITIAL_RUN);
    setPaused(false);
    setOver(false);
    setSave(IDLE);
    matchRef.current += 1;
    savingRef.current = false;
    setMatch((m) => m + 1);
  };

  // Cache Components oculta la ruta sin desmontarla y el motor se destruye:
  // el HUD y el modal se reinician para que coincidan con la partida nueva.
  useLayoutEffect(() => {
    if (!isAsteroids) return;
    return () => {
      setRun(INITIAL_RUN);
      setPaused(false);
      setOver(false);
      setSave(IDLE);
      matchRef.current += 1;
      savingRef.current = false;
    };
  }, [isAsteroids]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (savingRef.current || !normalizeName(name)) return;
    savingRef.current = true;
    const current = matchRef.current;
    setSave({ status: "saving" });

    let next: SaveState;
    try {
      const result = await saveScore({
        gameId: game.id,
        name,
        score: run.score,
      });
      next = result.ok
        ? { status: "saved" }
        : { status: "error", message: result.error };
    } catch {
      // La petición no llegó al servidor.
      next = {
        status: "error",
        message: "NO SE PUDO GUARDAR. INTÉNTALO DE NUEVO",
      };
    }

    if (current !== matchRef.current) return;
    savingRef.current = false;
    setSave(next);
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>
              {name}
            </div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{run.score.toLocaleString("es-ES")}</div>
          </div>
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">{"♥ ".repeat(run.lives).trim() || "—"}</div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(run.level).padStart(2, "0")}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button
            className="btn yellow"
            onClick={(e) => {
              // Sin foco, Espacio no vuelve a activar el botón.
              e.currentTarget.blur();
              setPaused((p) => !p);
            }}
          >
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button
            className="btn magenta"
            onClick={(e) => {
              e.currentTarget.blur();
              setOver(true);
            }}
          >
            FIN
          </button>
          <Link href={`/juegos/${game.id}`} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          {isAsteroids ? (
            <AsteroidsGameCanvas
              key={match}
              paused={paused || over}
              onStats={setRun}
              onGameOver={() => setOver(true)}
            />
          ) : (
            <div className="game-arena">
              <div className="grid-floor"></div>
              <div className="enemy e1"></div>
              <div className="enemy e2"></div>
              <div className="enemy e3"></div>
              <div className="player-ship"></div>
            </div>
          )}
          {isAsteroids && (
            <div className="keyboard-notice" role="note">
              <p className="title pixel neon-yellow">Necesitas un teclado</p>
              <p className="keys">
                <span>
                  <kbd>←</kbd>
                  <kbd>→</kbd> girar
                </span>
                <span>
                  <kbd>↑</kbd> impulsar
                </span>
                <span>
                  <kbd>Espacio</kbd> disparar
                </span>
              </p>
            </div>
          )}
          {paused && (
            <div
              className="crt-content"
              style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}
            >
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
                </div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    color: "var(--ink-dim)",
                    marginTop: 10,
                    letterSpacing: "0.16em",
                  }}
                >
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{game.title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {over && (
        <div className="modal-bd">
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{run.score.toLocaleString("es-ES")}</div>
            {canSave &&
              (save.status === "saved" ? (
                <div className="toast-saved" role="status">
                  ▸ PUNTUACIÓN GUARDADA_
                </div>
              ) : (
                <form onSubmit={handleSave}>
                  <div className="input-row">
                    <input
                      value={name}
                      onChange={(e) =>
                        setNameEdit(
                          e.target.value
                            .toUpperCase()
                            .slice(0, SCORE_LIMITS.name),
                        )
                      }
                      disabled={save.status === "saving"}
                      placeholder="TUS INICIALES"
                      aria-label="Tu nombre"
                    />
                    <button
                      type="submit"
                      className="btn yellow"
                      disabled={
                        save.status === "saving" || !normalizeName(name)
                      }
                    >
                      {save.status === "saving"
                        ? "GUARDANDO…"
                        : save.status === "error"
                          ? "REINTENTAR"
                          : "GUARDAR PUNTUACIÓN"}
                    </button>
                  </div>
                  {save.status === "error" && (
                    <p className="contact-error" role="alert">
                      {save.message}
                    </p>
                  )}
                </form>
              ))}
            <div className="actions">
              <button className="btn" onClick={restart}>
                JUGAR DE NUEVO
              </button>
              <Link href="/games" className="btn magenta">
                VOLVER AL VAULT
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
