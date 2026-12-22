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
import {
  GAME_REGISTRY,
  type GameDefinition,
  type GameStats,
} from "@/components/game-registry";
import { useSession } from "@/components/session-provider";
import { useGameSkin } from "@/components/use-game-skin";
import type { Game } from "@/lib/games";
import { normalizeName, SCORE_LIMITS } from "@/lib/scores";
import { SKINS } from "@/lib/skins";

// HUD de los juegos simulados.
const SIMULATED: Pick<GameDefinition, "initialStats" | "hud"> = {
  initialStats: { score: 0, lives: 3, level: 1 },
  hud: [
    { key: "lives", label: "Vidas", format: "hearts" },
    { key: "level", label: "Nivel", format: "padded" },
  ],
};

// Clase y texto de cada formato del HUD.
const HUD_FORMATS: Record<
  GameDefinition["hud"][number]["format"],
  { className: string; format: (value: number) => string }
> = {
  number: {
    className: "hud-stat",
    format: (value) => value.toLocaleString("es-ES"),
  },
  hearts: {
    className: "hud-stat lives",
    format: (value) => "♥ ".repeat(value).trim() || "—",
  },
  padded: {
    className: "hud-stat level",
    format: (value) => String(value).padStart(2, "0"),
  },
};

type SaveState =
  | { status: "idle" | "saving" | "saved" }
  | { status: "error"; message: string };

const IDLE: SaveState = { status: "idle" };

export function GamePlayer({ game }: { game: Game }) {
  const { user } = useSession();
  // Sin entrada en el registro, el juego sigue con la simulación.
  const engine: GameDefinition | undefined = GAME_REGISTRY[game.id];
  const { initialStats, hud } = engine ?? SIMULATED;
  const [run, setRun] = useState<GameStats>(initialStats);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [save, setSave] = useState<SaveState>(IDLE);
  // Skin por juego. Cambiarla no reinicia la partida ni toca la pausa.
  const [skin, setSkin] = useGameSkin(game.id);
  const hasSkins = engine?.hasSkins ?? false;
  // Identifica la partida: una respuesta que llega tarde no afecta a la siguiente.
  const matchRef = useRef(0);
  // Bloquea envíos repetidos antes de que React deshabilite el botón.
  const savingRef = useRef(false);
  // Cambiar la key del canvas lo remonta y crea una partida nueva.
  const [match, setMatch] = useState(0);
  // Con sesión se firma con el usuario de la cuenta; sin ella, con un nombre libre.
  const [nameEdit, setNameEdit] = useState<string | null>(null);
  const name = user?.name ?? nameEdit ?? "INVITADO";
  const canSave = game.hasLeaderboard && run.score > 0;

  // Puntuación simulada: solo corre en el cliente, dentro del efecto.
  useEffect(() => {
    if (engine || over || paused) return;
    const t = setInterval(() => {
      setRun((r) => {
        const score = r.score + Math.floor(10 + Math.random() * 90);
        const levelUp = score % 2500 < 100 && r.score % 2500 >= 100;
        return { ...r, score, level: levelUp ? r.level + 1 : r.level };
      });
    }, 220);
    return () => clearInterval(t);
  }, [engine, over, paused]);

  // Tecla P y pausa automática al perder el foco. Reanudar es siempre manual.
  useEffect(() => {
    if (!engine || over) return;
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
  }, [engine, over]);

  const restart = () => {
    setRun(initialStats);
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
    if (!engine) return;
    return () => {
      setRun(engine.initialStats);
      setPaused(false);
      setOver(false);
      setSave(IDLE);
      matchRef.current += 1;
      savingRef.current = false;
    };
  }, [engine]);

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
          {hud.map(({ key, label, format }) => (
            <div key={key} className={HUD_FORMATS[format].className}>
              <div className="l">{label}</div>
              <div className="v">{HUD_FORMATS[format].format(run[key])}</div>
            </div>
          ))}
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

      {hasSkins && (
        <div className="skin-picker" role="group" aria-label="Aspecto del juego">
          <span className="skin-picker-label">Pantalla</span>
          <div className="av-chips">
            {SKINS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className={`chip skin-chip${skin === id ? " active" : ""}`}
                aria-pressed={skin === id}
                onClick={(e) => {
                  // Sin foco, Espacio sigue siendo del juego.
                  e.currentTarget.blur();
                  setSkin(id);
                }}
              >
                <span className={`skin-swatch ${id}`} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="crt" data-skin={hasSkins ? skin : undefined}>
        <div className="crt-screen">
          {engine ? (
            <engine.Canvas
              key={match}
              paused={paused || over}
              skin={skin}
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
          {engine && (
            <div className="keyboard-notice" role="note">
              <p className="title pixel neon-yellow">Necesitas un teclado</p>
              <p className="keys">
                {engine.controls.map(({ keys, label }) => (
                  <span key={keys.join()}>
                    {keys.map((k) => (
                      <kbd key={k}>{k}</kbd>
                    ))}{" "}
                    {label}
                  </span>
                ))}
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
                      readOnly={user !== null}
                      disabled={save.status === "saving"}
                      placeholder="TUS INICIALES"
                      aria-label="Tu nombre"
                      aria-describedby={user ? "score-owner" : undefined}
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
                  {user && (
                    <p className="owner-note" id="score-owner">
                      Se guarda con el nombre de tu cuenta.
                    </p>
                  )}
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
