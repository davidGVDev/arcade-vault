// Motor de Serpentina (SPEC 09).
// El marcador, las frutas, el nivel, la pausa y el GAME OVER los dibuja la plataforma.

import { FRUIT_SPRITES, FRUITS_SRC, type Frame } from "./sprites";

export type SerpentinaStats = {
  score: number;
  fruits: number; // frutas comidas en la partida
  level: number;
};

export interface SerpentinaCallbacks {
  onStats: (stats: SerpentinaStats) => void;
  onGameOver: (finalScore: number) => void;
}

export interface SerpentinaGame {
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

interface Cell {
  x: number; // columna
  y: number; // fila
}

interface Fruit extends Cell {
  sprite: Frame;
}

type Direction = "up" | "down" | "left" | "right";

// ── Constants ─────────────────────────────────────────────────────────────────
const W = 800;
const H = 600;
const CELL = 40;
const COLS = W / CELL; // 20
const ROWS = H / CELL; // 15

const START_LENGTH = 3;
const FRUIT_SCORE = 10; // × nivel
const FRUITS_PER_LEVEL = 5;
const BASE_SPEED = 8; // casillas por segundo
const MAX_SPEED = 16;
const MAX_QUEUE = 2;
const MAX_DT = 0.05; // s

const FRUIT_BOX = 38; // px
const SEGMENT_INSET = 3; // px

const BG_COLOR = "#0a0a0f";
const GRID_COLOR = "rgba(0, 245, 255, 0.07)";
const SNAKE_COLOR = "#00ff88";
const HEAD_COLOR = "#b8ffdc";
const TEXT_COLOR = "#e6e9ff";

const DELTAS: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITES: Record<Direction, Direction> = {
  up: "down",
  down: "up",
  left: "right",
  right: "left",
};

// Por event.code, para que WASD no dependa de la distribución del teclado.
const KEY_DIRECTIONS: Record<string, Direction | undefined> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
};

// ── Utils ─────────────────────────────────────────────────────────────────────
const sameCell = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

const randInt = (max: number) => Math.floor(Math.random() * max);

// ── Partida ───────────────────────────────────────────────────────────────────
export function createSerpentinaGame(
  canvas: HTMLCanvasElement,
  callbacks: SerpentinaCallbacks,
): SerpentinaGame {
  canvas.width = W;
  canvas.height = H;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo obtener el contexto 2D del canvas");
  const ctx: CanvasRenderingContext2D = context;
  const sheet = new Image();

  // ── Estado ──────────────────────────────────────────────────────────────────
  // La cabeza es el primer elemento.
  const snake: Cell[] = Array.from({ length: START_LENGTH }, (_, i) => ({
    x: COLS / 2 - i,
    y: Math.floor(ROWS / 2),
  }));
  let direction: Direction = "right";
  const queue: Direction[] = [];
  let fruit: Fruit | null = null;
  let score = 0;
  let fruits = 0;
  let level = 1;
  let started = false;
  let paused = false;
  let gameOver = false;
  let stepTime = 0; // tiempo acumulado hacia el siguiente paso, en s

  let lastStats: SerpentinaStats | null = null;
  let gameOverSent = false;

  // Devuelve null si la serpiente ocupa todo el tablero.
  function spawnFruit(): Fruit | null {
    const free: Cell[] = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (!snake.some((s) => s.x === x && s.y === y)) free.push({ x, y });
      }
    }
    if (free.length === 0) return null;
    return {
      ...free[randInt(free.length)],
      sprite: FRUIT_SPRITES[randInt(FRUIT_SPRITES.length)],
    };
  }

  // ── Update ──────────────────────────────────────────────────────────────────
  const speed = () => Math.min(MAX_SPEED, BASE_SPEED + (level - 1));

  function step() {
    direction = queue.shift() ?? direction;
    const head = {
      x: snake[0].x + DELTAS[direction].x,
      y: snake[0].y + DELTAS[direction].y,
    };
    const eating = fruit !== null && sameCell(head, fruit);

    const outside =
      head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS;
    // Si no come, la cola deja libre su casilla en este mismo paso.
    const body = eating ? snake : snake.slice(0, -1);
    if (outside || body.some((s) => sameCell(s, head))) {
      gameOver = true;
      return;
    }

    snake.unshift(head);
    if (!eating) {
      snake.pop();
      return;
    }

    // El multiplicador es el nivel anterior a comer la fruta.
    score += FRUIT_SCORE * level;
    fruits++;
    level = Math.floor(fruits / FRUITS_PER_LEVEL) + 1;
    fruit = spawnFruit();
    if (!fruit) gameOver = true;
  }

  function update(dt: number) {
    if (!started || gameOver) return;
    stepTime += dt;
    const interval = 1 / speed();
    // MAX_DT es menor que el intervalo más corto: como mucho, un paso por fotograma.
    if (stepTime >= interval) {
      stepTime -= interval;
      step();
    }
  }

  // ── Draw ────────────────────────────────────────────────────────────────────
  function drawGrid() {
    ctx.strokeStyle = GRID_COLOR;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = CELL; x < W; x += CELL) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
    }
    for (let y = CELL; y < H; y += CELL) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
    }
    ctx.stroke();
  }

  // Centrada en su casilla y a escala para caber sin deformarse.
  function drawFruit({ x, y, sprite }: Fruit) {
    const { sx, sy, sw, sh } = sprite;
    const scale = Math.min(FRUIT_BOX / sw, FRUIT_BOX / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    ctx.imageSmoothingEnabled = false; // pixel art
    ctx.drawImage(
      sheet,
      sx,
      sy,
      sw,
      sh,
      x * CELL + (CELL - dw) / 2,
      y * CELL + (CELL - dh) / 2,
      dw,
      dh,
    );
  }

  function fillSegments(segments: Cell[], color: string) {
    const size = CELL - SEGMENT_INSET * 2;
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = SNAKE_COLOR;
    ctx.shadowBlur = 14;
    // Un solo relleno: el resplandor cuesta lo mismo con 3 segmentos que con 300.
    ctx.beginPath();
    for (const { x, y } of segments) {
      ctx.roundRect(
        x * CELL + SEGMENT_INSET,
        y * CELL + SEGMENT_INSET,
        size,
        size,
        8,
      );
    }
    ctx.fill();
    ctx.restore();
  }

  function drawEyes() {
    const { x: dx, y: dy } = DELTAS[direction];
    const cx = snake[0].x * CELL + CELL / 2;
    const cy = snake[0].y * CELL + CELL / 2;
    ctx.fillStyle = BG_COLOR;
    ctx.beginPath();
    // Dos ojos adelantados, a ambos lados del eje de avance.
    for (const side of [-1, 1]) {
      const ex = cx + dx * 7 - dy * side * 8;
      const ey = cy + dy * 7 + dx * side * 8;
      ctx.moveTo(ex + 4, ey);
      ctx.arc(ex, ey, 4, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  function drawStartHint() {
    ctx.font = "bold 24px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // Contorno del color del fondo para que se lea sobre la rejilla o la fruta.
    ctx.lineWidth = 6;
    ctx.lineJoin = "round";
    ctx.strokeStyle = BG_COLOR;
    ctx.strokeText("PULSA UNA FLECHA O WASD", W / 2, H * 0.72);
    ctx.fillStyle = TEXT_COLOR;
    ctx.fillText("PULSA UNA FLECHA O WASD", W / 2, H * 0.72);
  }

  function draw() {
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, W, H);
    drawGrid();
    if (fruit) drawFruit(fruit);
    fillSegments(snake.slice(1), SNAKE_COLOR);
    fillSegments(snake.slice(0, 1), HEAD_COLOR);
    drawEyes();
    if (!started) drawStartHint();
  }

  // ── Avisos a la plataforma ──────────────────────────────────────────────────
  function notify() {
    if (
      !lastStats ||
      lastStats.score !== score ||
      lastStats.fruits !== fruits ||
      lastStats.level !== level
    ) {
      lastStats = { score, fruits, level };
      callbacks.onStats(lastStats);
    }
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
  function turn(next: Direction) {
    if (!started) {
      // El giro de 180° no arranca la partida.
      if (next === OPPOSITES[direction]) return;
      started = true;
      if (next !== direction) queue.push(next);
      return;
    }
    const last = queue.at(-1) ?? direction;
    if (next === last || next === OPPOSITES[last]) return;
    if (queue.length < MAX_QUEUE) queue.push(next);
  }

  function handleKeyDown(e: KeyboardEvent) {
    // En pausa o tras el final, el teclado vuelve a ser de la página.
    if (paused || gameOver) return;
    // Con modificadores es un atajo del navegador (Ctrl+W, Alt+←).
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const next = KEY_DIRECTIONS[e.code];
    if (!next) return;
    e.preventDefault();
    turn(next);
  }

  // ── Loop principal ──────────────────────────────────────────────────────────
  let lastTime: number | null = null;
  let frame = 0;

  function loop(ts: number) {
    frame = requestAnimationFrame(loop);
    if (paused) return; // el canvas conserva el último fotograma
    const dt =
      lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, MAX_DT);
    lastTime = ts;
    update(dt);
    render();
  }

  fruit = spawnFruit();
  window.addEventListener("keydown", handleKeyDown);

  // El bucle arranca cuando las frutas están listas.
  sheet.onload = () => {
    render();
    frame = requestAnimationFrame(loop);
  };
  sheet.onerror = () => {
    console.error(`No se pudo cargar ${FRUITS_SRC}`);
  };
  sheet.src = FRUITS_SRC;

  return {
    setPaused(value: boolean) {
      if (value === paused) return;
      paused = value;
      // Sin salto de tiempo al reanudar.
      lastTime = null;
    },
    destroy() {
      // Si la imagen aún no ha llegado, el bucle ya no arranca.
      sheet.onload = null;
      sheet.onerror = null;
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleKeyDown);
    },
  };
}
