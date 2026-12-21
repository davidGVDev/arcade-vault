// Motor de Ranaria (specs/game-jam/ranaria/01-frogger-core.md).
// La pausa y el GAME OVER los dibuja la plataforma.
// Los colores salen de la paleta de la skin (lib/ranaria/skins.ts).

import type { SkinId } from "@/lib/skins";
import {
  BELT,
  buildLanes,
  CANVAS_H,
  CANVAS_W,
  CELL,
  COLS,
  frogTime,
  HOP_TIME,
  NEST_COLS,
  NEST_SCORE,
  NEST_WIDTH,
  PAD_DOWN_TIME,
  PAD_UP_TIME,
  PAD_WARN_TIME,
  ROW_HUD,
  ROW_NESTS,
  ROW_START,
  ROUND_SCORE,
  ROW_ZONES,
  START_COL,
  START_LIVES,
  STEP_SCORE,
  TIME_SCORE,
  type Direction,
  type Entity,
  type Frog,
  type Lane,
  type VehicleKind,
} from "./lanes";
import { RANARIA_SKINS } from "./skins";

export type RanariaStats = {
  score: number;
  lives: number;
  level: number;
};

export interface RanariaCallbacks {
  onStats: (stats: RanariaStats) => void;
  onGameOver: (finalScore: number) => void;
}

export interface RanariaGame {
  setPaused: (paused: boolean) => void;
  /** Cambia la paleta sin reiniciar la partida */
  setSkin: (skin: SkinId) => void;
  destroy: () => void;
}

// Por event.code, para no depender de la distribución del teclado.
const KEY_DIRECTIONS: Record<string, Direction | undefined> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

const DELTAS: Record<Direction, { dx: number; dRow: number }> = {
  up: { dx: 0, dRow: -1 },
  down: { dx: 0, dRow: 1 },
  left: { dx: -CELL, dRow: 0 },
  right: { dx: CELL, dRow: 0 },
};

const MAX_DT = 0.05; // s
const HOP_HEIGHT = 10; // px
const HIT_INSET = 6; // px de margen del cuerpo de la rana ante un vehículo

// ── Partida ───────────────────────────────────────────────────────────────────
export function createRanariaGame(
  canvas: HTMLCanvasElement,
  callbacks: RanariaCallbacks,
  skin: SkinId,
): RanariaGame {
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo obtener el contexto 2D del canvas");
  const ctx: CanvasRenderingContext2D = context;

  let palette = RANARIA_SKINS[skin];

  // ── Estado ──────────────────────────────────────────────────────────────────
  let level = 1;
  let score = 0;
  let lives = START_LIVES;
  let lanes: Lane[] = buildLanes(level);
  const nests: boolean[] = NEST_COLS.map(() => false);
  const frog: Frog = { x: START_COL * CELL, row: ROW_START, hop: null };
  let pending: Direction | null = null;
  let timeLeft = frogTime(level);
  let clock = 0; // s, para el ciclo de los nenúfares
  let started = false; // el tiempo corre desde la primera pulsación
  let bestRow = ROW_START; // fila más alta que ha pisado la rana actual
  let paused = false;
  let gameOver = false;

  let lastStats: RanariaStats | null = null;
  let gameOverSent = false;

  // Segundos dentro del ciclo de inmersión de un grupo de nenúfares.
  const padTime = ({ phase }: Entity) =>
    (clock + phase) % (PAD_UP_TIME + PAD_DOWN_TIME);

  // ── Update ──────────────────────────────────────────────────────────────────
  function moveLanes(dt: number) {
    for (const { speed, dir, entities } of lanes) {
      for (const entity of entities) {
        entity.x += speed * dir * dt;
        if (entity.x >= CANVAS_W) entity.x -= BELT;
        else if (entity.x < CANVAS_W - BELT) entity.x += BELT;
      }
    }
  }

  function startHop(direction: Direction) {
    const { dx, dRow } = DELTAS[direction];
    const row = frog.row + dRow;
    if (row < ROW_NESTS || row > ROW_START) return;
    let x = frog.x + dx;
    if (dx !== 0 && (x < 0 || x > CANVAS_W - CELL)) return;
    // Fuera del río la rana vuelve a la columna más cercana.
    if (ROW_ZONES[row] !== "river") {
      const col = Math.round(x / CELL);
      x = Math.min(Math.max(col, 0), COLS - 1) * CELL;
    }
    frog.hop = { fromX: frog.x, fromRow: frog.row, time: 0 };
    frog.x = x;
    frog.row = row;
  }

  // Posición dibujada: durante el salto, entre el origen y el destino.
  function frogPosition() {
    const { hop } = frog;
    if (!hop) return { x: frog.x, y: frog.row * CELL, t: 1 };
    const t = Math.min(hop.time / HOP_TIME, 1);
    return {
      x: hop.fromX + (frog.x - hop.fromX) * t,
      y: (hop.fromRow + (frog.row - hop.fromRow) * t) * CELL,
      t,
    };
  }

  // Sale una rana nueva desde la salida.
  function resetFrog() {
    frog.x = START_COL * CELL;
    frog.row = ROW_START;
    frog.hop = null;
    pending = null;
    bestRow = ROW_START;
    timeLeft = frogTime(level);
  }

  // Resta una vida: sale otra rana o, sin vidas, termina la partida.
  function killFrog() {
    if (gameOver) return;
    lives--;
    if (lives > 0) resetFrog();
    else gameOver = true; // la última escena queda congelada
  }

  // Con los 4 nidos llenos: ronda nueva, más rápida y con menos tiempo.
  function completeRound() {
    score += ROUND_SCORE;
    level++;
    nests.fill(false);
    lanes = buildLanes(level);
    resetFrog(); // con el nivel ya subido, para el tiempo nuevo
  }

  // ── Colisiones y soporte ────────────────────────────────────────────────────
  function hitByVehicle() {
    const { hop } = frog;
    // El salto cuenta en la fila de origen hasta la mitad.
    const row = hop && hop.time < HOP_TIME / 2 ? hop.fromRow : frog.row;
    if (ROW_ZONES[row] !== "road") return false;
    const { x } = frogPosition();
    const left = x + HIT_INSET;
    const right = x + CELL - HIT_INSET;
    return lanes.some(
      (lane) =>
        lane.row === row &&
        lane.entities.some((e) => left < e.x + e.width && right > e.x),
    );
  }

  // Carril del río cuyo tronco o nenúfar a flote sostiene el centro de la rana.
  function getSupport(): Lane | null {
    const center = frog.x + CELL / 2;
    const lane = lanes.find((l) => l.row === frog.row);
    if (!lane) return null;
    const supported = lane.entities.some(
      (e) =>
        center >= e.x &&
        center <= e.x + e.width &&
        (lane.kind !== "nenufares" || padTime(e) < PAD_UP_TIME),
    );
    return supported ? lane : null;
  }

  function addAdvanceScore() {
    if (frog.row >= bestRow) return;
    score += STEP_SCORE * (bestRow - frog.row);
    bestRow = frog.row;
  }

  function checkNest() {
    const col = frog.x / CELL;
    const nest = NEST_COLS.findIndex(
      (first) => col >= first && col < first + NEST_WIDTH,
    );
    // Juncos o nido ocupado.
    if (nest < 0 || nests[nest]) {
      killFrog();
      return;
    }
    addAdvanceScore();
    nests[nest] = true;
    score += NEST_SCORE + TIME_SCORE * Math.floor(timeLeft);
    if (nests.every(Boolean)) completeRound();
    else resetFrog();
  }

  // Resuelve la casilla en la que acaba de aterrizar.
  function land() {
    if (frog.row === ROW_NESTS) checkNest();
    else if (ROW_ZONES[frog.row] === "river" && !getSupport()) killFrog();
    else addAdvanceScore();
  }

  function updateFrog(dt: number) {
    // El río arrastra a la rana posada; sin apoyo o fuera del canvas, muere.
    if (!frog.hop && ROW_ZONES[frog.row] === "river") {
      const lane = getSupport();
      if (lane) frog.x += lane.speed * lane.dir * dt;
      const center = frog.x + CELL / 2;
      if (!lane || center < 0 || center > CANVAS_W) killFrog();
    }

    if (frog.hop) {
      frog.hop.time += dt;
      if (frog.hop.time >= HOP_TIME) {
        frog.hop = null;
        land();
      }
    }
    if (!frog.hop && pending) {
      startHop(pending);
      pending = null;
    }
    if (hitByVehicle()) killFrog();
  }

  function update(dt: number) {
    if (gameOver) return;
    clock += dt;
    moveLanes(dt);
    if (started) timeLeft = Math.max(0, timeLeft - dt);
    updateFrog(dt);
    // Después de la rana: llegar a un nido en el último instante cuenta.
    if (timeLeft === 0) killFrog();
  }

  // ── Draw ────────────────────────────────────────────────────────────────────
  // Resplandor de la skin para la próxima forma; `null` lo quita.
  function setGlow(color: string | null) {
    const on = color !== null && palette.glow > 0;
    ctx.shadowBlur = on ? palette.glow : 0;
    ctx.shadowColor = on ? color : "transparent";
  }

  // Traza un círculo o, en las skins de bloques, un cuadrado.
  function traceCircle(x: number, y: number, radius: number) {
    ctx.beginPath();
    if (palette.shape === "square") {
      ctx.rect(x - radius, y - radius, radius * 2, radius * 2);
    } else {
      ctx.arc(x, y, radius, 0, Math.PI * 2);
    }
  }

  function fillRound(
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
    color: string,
  ) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, palette.shape === "square" ? 0 : radius);
    ctx.fill();
  }

  function fillCircle(x: number, y: number, radius: number, color: string) {
    ctx.fillStyle = color;
    traceCircle(x, y, radius);
    ctx.fill();
  }

  function drawBackground() {
    ROW_ZONES.forEach((zone, row) => {
      const y = row * CELL;
      ctx.fillStyle = {
        hud: palette.hud,
        nests: palette.river,
        river: palette.river,
        road: palette.road,
        safe: palette.safe,
      }[zone];
      ctx.fillRect(0, y, CANVAS_W, CELL);

      if (zone === "safe") {
        for (let col = 0; col < COLS; col++) {
          const x = col * CELL;
          fillCircle(x + 10, y + 12, 3, palette.safeDetail);
          fillCircle(x + 28, y + 28, 4, palette.safeDetail);
        }
      }
      // Línea discontinua entre dos carriles de carretera.
      if (zone === "road" && ROW_ZONES[row - 1] === "road") {
        ctx.fillStyle = palette.roadLine;
        for (let x = 8; x < CANVAS_W; x += CELL) ctx.fillRect(x, y - 1, 20, 2);
      }
    });
  }

  // Rejilla o scanlines de la skin. Un único trazado: los cruces de la rejilla
  // no se pintan dos veces.
  function drawBackdrop() {
    const { backdrop } = palette;
    if (!backdrop) return;
    ctx.globalAlpha = backdrop.alpha;
    ctx.fillStyle = backdrop.color;
    ctx.beginPath();
    for (let y = 0; y < CANVAS_H; y += backdrop.step) {
      ctx.rect(0, y, CANVAS_W, 1);
    }
    if (backdrop.kind === "grid") {
      for (let x = 0; x < CANVAS_W; x += backdrop.step) {
        ctx.rect(x, 0, 1, CANVAS_H);
      }
    }
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawNests() {
    const y = ROW_NESTS * CELL;
    // Juncos en todas las columnas; los nidos los tapan.
    ctx.fillStyle = palette.reeds;
    for (let x = 0; x < CANVAS_W; x += 8) {
      const height = 26 + ((x / 8) % 3) * 6;
      ctx.fillRect(x + 2, y + CELL - height, 4, height);
    }
    NEST_COLS.forEach((col, i) => {
      const x = col * CELL;
      const width = NEST_WIDTH * CELL;
      fillRound(x + 2, y + 2, width - 4, CELL - 4, 10, palette.nest);
      ctx.strokeStyle = palette.nestBorder;
      ctx.lineWidth = 2;
      setGlow(palette.nestBorder);
      ctx.stroke();
      setGlow(null);
      if (nests[i]) drawFrog(x + width / 2, y + CELL / 2, false);
    });
  }

  function drawLog(x: number, y: number, width: number) {
    setGlow(palette.log);
    fillRound(x, y + 6, width, CELL - 12, 12, palette.log);
    setGlow(null);
    ctx.fillStyle = palette.logLine;
    for (let lx = x + 18; lx < x + width - 24; lx += 34) {
      ctx.fillRect(lx, y + 14, 20, 2);
      ctx.fillRect(lx + 8, y + 25, 18, 2);
    }
    fillCircle(x + width - 10, y + CELL / 2, 7, palette.logLine);
  }

  function drawPads(entity: Entity, y: number) {
    const time = padTime(entity);
    const sunk = time >= PAD_UP_TIME;
    // Parpadeo antes de hundirse: 4 cambios por segundo de aviso.
    const warning = !sunk && time >= PAD_UP_TIME - PAD_WARN_TIME;
    if (warning && Math.floor(time * 8) % 2 === 0) ctx.globalAlpha = 0.4;

    for (let x = entity.x; x < entity.x + entity.width; x += CELL) {
      const cx = x + CELL / 2;
      const cy = y + CELL / 2;
      if (sunk) {
        ctx.strokeStyle = palette.padSunk;
        ctx.lineWidth = 2;
        traceCircle(cx, cy, 14);
        ctx.stroke();
        continue;
      }
      setGlow(palette.pad);
      fillCircle(cx, cy, 17, palette.pad);
      setGlow(null);
      // Muesca y nervios de la hoja.
      ctx.strokeStyle = palette.padLine;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const angle of [-0.9, 0.9, 2.4, -2.4]) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(angle) * 15, cy + Math.sin(angle) * 15);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawVehicle(
    kind: VehicleKind,
    x: number,
    y: number,
    width: number,
    dir: 1 | -1,
  ) {
    const color = palette.vehicles[kind];
    const inset = kind === "moto" ? 13 : kind === "deportivo" ? 10 : 7;
    for (const wx of [x + 10, x + width - 10]) {
      fillCircle(wx, y + inset, 5, palette.wheel);
      fillCircle(wx, y + CELL - inset, 5, palette.wheel);
    }

    if (kind === "camion") {
      // Caja y cabina separadas; la cabina va delante.
      const cab = 34;
      const boxX = dir === 1 ? x + 2 : x + cab + 4;
      const cabX = dir === 1 ? x + width - cab - 2 : x + 2;
      setGlow(color);
      fillRound(boxX, y + 6, width - cab - 6, CELL - 12, 3, color);
      setGlow(palette.truckCab);
      fillRound(cabX, y + 8, cab, CELL - 16, 7, palette.truckCab);
    } else {
      setGlow(color);
      fillRound(x + 2, y + inset, width - 4, CELL - inset * 2, 8, color);
    }

    setGlow(null);

    // Parabrisas en el morro.
    const glassX = dir === 1 ? x + width - 14 : x + 6;
    fillRound(glassX, y + 13, 8, CELL - 26, 2, palette.glass);
  }

  function drawLanes() {
    for (const { row, kind, dir, entities } of lanes) {
      const y = row * CELL;
      for (const entity of entities) {
        if (kind === "tronco") drawLog(entity.x, y, entity.width);
        else if (kind === "nenufares") drawPads(entity, y);
        else drawVehicle(kind, entity.x, y, entity.width, dir);
      }
    }
  }

  // Centrada en (cx, cy). Al saltar estira las patas.
  function drawFrog(cx: number, cy: number, hopping: boolean, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = palette.frogDark;
    ctx.lineWidth = 5;
    ctx.lineCap = palette.shape === "square" ? "square" : "round";
    ctx.beginPath();
    const reach = hopping ? 19 : 14;
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        ctx.moveTo(sx * 8, sy * 4);
        ctx.lineTo(sx * reach, sy * (hopping ? 17 : 11));
      }
    }
    ctx.stroke();

    ctx.fillStyle = palette.frog;
    ctx.beginPath();
    if (palette.shape === "square") ctx.rect(-13, -10, 26, 22);
    else ctx.ellipse(0, 1, 14, 12, 0, 0, Math.PI * 2);
    setGlow(palette.frog);
    ctx.fill();
    setGlow(null);
    for (const sx of [-1, 1]) {
      fillCircle(sx * 7, -9, 5, palette.eye);
      fillCircle(sx * 7, -10, 2.5, palette.pupil);
    }
    ctx.restore();
  }

  function drawPlayer() {
    const { x, y, t } = frogPosition();
    const lift = Math.sin(t * Math.PI) * HOP_HEIGHT;
    drawFrog(x + CELL / 2, y + CELL / 2 - lift, frog.hop !== null);
  }

  function drawHud() {
    const y = ROW_HUD * CELL;
    ctx.font = "bold 16px monospace";
    ctx.textBaseline = "middle";
    ctx.fillStyle = palette.text;
    ctx.textAlign = "left";
    ctx.fillText(`PUNTOS ${score}`, 10, y + 17);
    ctx.textAlign = "center";
    ctx.fillText(`NIVEL ${level}`, CANVAS_W / 2, y + 17);
    for (let i = 0; i < lives; i++) {
      drawFrog(CANVAS_W - 22 - i * 30, y + 17, false, 0.65);
    }

    const ratio = timeLeft / frogTime(level);
    ctx.fillStyle =
      ratio > 0.5
        ? palette.timeOk
        : ratio > 0.25
          ? palette.timeWarn
          : palette.timeLow;
    ctx.fillRect(0, y + CELL - 7, CANVAS_W * ratio, 5);
  }

  function draw() {
    drawBackground();
    drawBackdrop();
    drawNests();
    drawLanes();
    if (!gameOver) drawPlayer();
    drawHud();
  }

  // ── Avisos a la plataforma ──────────────────────────────────────────────────
  function notify() {
    if (
      !lastStats ||
      lastStats.score !== score ||
      lastStats.lives !== lives ||
      lastStats.level !== level
    ) {
      lastStats = { score, lives, level };
      callbacks.onStats(lastStats);
    }
    // Después de onStats, para que el HUD ya muestre 0 vidas.
    if (gameOver && !gameOverSent) {
      gameOverSent = true;
      callbacks.onGameOver(score);
    }
  }

  function render() {
    draw();
    notify();
  }

  // ── Input ───────────────────────────────────────────────────────────────────
  function handleKeyDown(e: KeyboardEvent) {
    // En pausa o tras el final, el teclado vuelve a ser de la página.
    if (paused || gameOver) return;
    // Con modificadores es un atajo del navegador (Alt+←).
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const direction = KEY_DIRECTIONS[e.code];
    if (!direction) return;
    e.preventDefault();
    if (e.repeat) return;
    started = true;
    pending = direction; // durante un salto solo se guarda la última
  }

  // ── Loop principal ──────────────────────────────────────────────────────────
  let lastTime: number | null = null;
  let frame = 0;

  function loop(ts: number) {
    frame = requestAnimationFrame(loop);
    const dt =
      lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, MAX_DT);
    lastTime = ts;
    // En pausa se sigue dibujando, sin avanzar la partida.
    if (!paused) update(dt);
    render();
  }

  window.addEventListener("keydown", handleKeyDown);
  render();
  frame = requestAnimationFrame(loop);

  return {
    setPaused(value: boolean) {
      paused = value;
    },
    setSkin(next: SkinId) {
      // El bucle dibuja también en pausa: el siguiente fotograma ya la usa.
      palette = RANARIA_SKINS[next];
    },
    destroy() {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleKeyDown);
    },
  };
}
