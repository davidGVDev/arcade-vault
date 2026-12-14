// Port de references/started-games/04-arkanoid/game.js.
// El marcador, las vidas, el nivel, la pausa y el GAME OVER los dibuja la plataforma.

import { BLOCK_COLS, LEVELS, type BlockColor } from "./levels";
import {
  BALL_SPRITE,
  BLOCK_SPRITES,
  EXPLOSION_DURATION,
  EXPLOSION_FRAMES,
  PADDLE_SPRITE,
  SPRITESHEET_SRC,
  type Frame,
} from "./sprites";

export type BloqueBusterStats = {
  score: number;
  lives: number; // 3 al empezar, 0 al perder
  level: number; // de 1 a 5
};

export interface BloqueBusterCallbacks {
  onStats: (stats: BloqueBusterStats) => void;
  onGameOver: (finalScore: number) => void;
}

export interface BloqueBusterGame {
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Block extends Rect {
  color: BlockColor;
  alive: boolean;
}

interface Explosion extends Rect {
  color: BlockColor;
  elapsed: number; // ms
}

// ── Constants ─────────────────────────────────────────────────────────────────
const W = 800;
const H = 600;

const PADDLE_W = 81;
const PADDLE_H = 14;
const PADDLE_Y = 560;
const PADDLE_SPEED = 400;

const BALL_SIZE = 16;
const BASE_BALL_VX = 200;
const BASE_BALL_VY = -300;

const BLOCK_W = 64;
const BLOCK_H = 24;
const BLOCKS_ORIGIN_X = (W - BLOCK_COLS * BLOCK_W) / 2;
const BLOCKS_ORIGIN_Y = 80;

const START_LIVES = 3;
const BLOCK_SCORE = 10;
const MAX_DT = 0.05; // s

// ── Utils ─────────────────────────────────────────────────────────────────────
const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

const clampPaddle = (x: number) => Math.max(0, Math.min(W - PADDLE_W, x));

// ── Partida ───────────────────────────────────────────────────────────────────
export function createBloqueBusterGame(
  canvas: HTMLCanvasElement,
  callbacks: BloqueBusterCallbacks,
): BloqueBusterGame {
  canvas.width = W;
  canvas.height = H;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo obtener el contexto 2D del canvas");
  const ctx: CanvasRenderingContext2D = context;
  const sheet = new Image();

  // ── Estado ──────────────────────────────────────────────────────────────────
  const paddle: Rect = {
    x: (W - PADDLE_W) / 2,
    y: PADDLE_Y,
    w: PADDLE_W,
    h: PADDLE_H,
  };
  const ball = { x: 0, y: 0, w: BALL_SIZE, h: BALL_SIZE, vx: 0, vy: 0 };
  const keys = { ArrowLeft: false, ArrowRight: false };

  let blocks: Block[] = [];
  let explosions: Explosion[] = [];
  let score = 0;
  let lives = START_LIVES;
  let level = 1;
  let paused = false;
  let gameOver = false; // tanto al perder como al ganar

  let lastStats: BloqueBusterStats | null = null;
  let gameOverSent = false;

  // Saque: la pelota sale de encima de la paleta hacia arriba y a la derecha.
  function serve() {
    const { speed } = LEVELS[level - 1];
    ball.x = paddle.x + (paddle.w - ball.w) / 2;
    ball.y = paddle.y - ball.h;
    ball.vx = BASE_BALL_VX * speed;
    ball.vy = BASE_BALL_VY * speed;
  }

  function loadLevel(n: number) {
    level = n;
    blocks = LEVELS[n - 1].blocks.map(({ col, row, color }) => ({
      x: BLOCKS_ORIGIN_X + col * BLOCK_W,
      y: BLOCKS_ORIGIN_Y + row * BLOCK_H,
      w: BLOCK_W,
      h: BLOCK_H,
      color,
      alive: true,
    }));
    explosions = [];
    serve();
  }

  // ── Update ──────────────────────────────────────────────────────────────────
  function movePaddle(dt: number) {
    if (keys.ArrowLeft) paddle.x = clampPaddle(paddle.x - PADDLE_SPEED * dt);
    if (keys.ArrowRight) paddle.x = clampPaddle(paddle.x + PADDLE_SPEED * dt);
  }

  function bounceWalls() {
    if (ball.x <= 0) {
      ball.x = 0;
      ball.vx = Math.abs(ball.vx);
    }
    if (ball.x + ball.w >= W) {
      ball.x = W - ball.w;
      ball.vx = -Math.abs(ball.vx);
    }
    if (ball.y <= 0) {
      ball.y = 0;
      ball.vy = Math.abs(ball.vy);
    }
  }

  // Rebote de ángulo fijo: solo cambia el sentido vertical.
  function bouncePaddle() {
    if (
      ball.vy > 0 &&
      ball.x + ball.w > paddle.x &&
      ball.x < paddle.x + paddle.w &&
      ball.y + ball.h >= paddle.y &&
      ball.y + ball.h <= paddle.y + paddle.h + 8
    ) {
      ball.y = paddle.y - ball.h;
      ball.vy = -Math.abs(ball.vy);
    }
  }

  function hitBlocks() {
    // Un bloque por fotograma.
    const block = blocks.find((b) => b.alive && overlaps(ball, b));
    if (!block) return;
    block.alive = false;
    explosions.push({
      x: block.x,
      y: block.y,
      w: block.w,
      h: block.h,
      color: block.color,
      elapsed: 0,
    });
    score += BLOCK_SCORE;
    ball.vy = -ball.vy;

    if (blocks.some((b) => b.alive)) return;
    if (level < LEVELS.length) loadLevel(level + 1);
    else gameOver = true;
  }

  function loseBall() {
    if (ball.y <= H) return;
    lives--;
    if (lives <= 0) gameOver = true;
    else serve();
  }

  function update(dt: number) {
    if (gameOver) return;
    movePaddle(dt);
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    bounceWalls();
    bouncePaddle();
    hitBlocks();

    for (const explosion of explosions) explosion.elapsed += dt * 1000;
    explosions = explosions.filter((e) => e.elapsed < EXPLOSION_DURATION);

    loseBall();
  }

  // ── Draw ────────────────────────────────────────────────────────────────────
  function drawFrame({ sx, sy, sw, sh }: Frame, { x, y, w, h }: Rect) {
    ctx.drawImage(sheet, sx, sy, sw, sh, x, y, w, h);
  }

  function draw() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);

    for (const block of blocks) {
      if (block.alive) drawFrame(BLOCK_SPRITES[block.color], block);
    }
    for (const explosion of explosions) {
      const frames = EXPLOSION_FRAMES[explosion.color];
      const index = Math.floor(
        (explosion.elapsed / EXPLOSION_DURATION) * frames.length,
      );
      drawFrame(frames[Math.min(index, frames.length - 1)], explosion);
    }

    drawFrame(PADDLE_SPRITE, paddle);
    drawFrame(BALL_SPRITE, ball);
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
  const isArrow = (code: string): code is keyof typeof keys => code in keys;

  function releaseKeys() {
    keys.ArrowLeft = false;
    keys.ArrowRight = false;
  }

  function handleKeyDown(e: KeyboardEvent) {
    // En pausa o tras el final, el teclado vuelve a ser de la página.
    if (paused || gameOver) return;
    // Con modificadores es un atajo del navegador (Alt+← vuelve atrás).
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!isArrow(e.code)) return;
    e.preventDefault();
    keys[e.code] = true;
  }

  function handleKeyUp(e: KeyboardEvent) {
    if (isArrow(e.code)) keys[e.code] = false;
  }

  // El centro de la paleta sigue al puntero; el canvas está escalado por CSS.
  function handleMouseMove(e: MouseEvent) {
    if (paused || gameOver) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    const mouseX = (e.clientX - rect.left) * (W / rect.width);
    paddle.x = clampPaddle(mouseX - paddle.w / 2);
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

  loadLevel(1);
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  canvas.addEventListener("mousemove", handleMouseMove);

  // El bucle arranca cuando los sprites están listos.
  sheet.onload = () => {
    render();
    frame = requestAnimationFrame(loop);
  };
  sheet.onerror = () => {
    console.error(`No se pudo cargar ${SPRITESHEET_SRC}`);
  };
  sheet.src = SPRITESHEET_SRC;

  return {
    setPaused(value: boolean) {
      if (value === paused) return;
      paused = value;
      // Si se pierde el foco, el keyup no llega: la paleta no debe seguir sola.
      if (paused) releaseKeys();
      // Sin salto de tiempo al reanudar.
      lastTime = null;
    },
    destroy() {
      // Si la imagen aún no ha llegado, el bucle ya no arranca.
      sheet.onload = null;
      sheet.onerror = null;
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      canvas.removeEventListener("mousemove", handleMouseMove);
    },
  };
}
