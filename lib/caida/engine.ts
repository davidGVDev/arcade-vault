// Port de references/started-games/03-tetris/game.js.
// El marcador, las líneas, el nivel y el GAME OVER los dibuja la plataforma.

export type CaidaStats = {
  score: number;
  lives: number; // 1 al empezar, 0 al perder
  lines: number;
  level: number;
};

export interface CaidaCallbacks {
  onStats: (stats: CaidaStats) => void;
  onGameOver: (finalScore: number) => void;
}

export interface CaidaGame {
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

type Shape = number[][];

interface Piece {
  shape: Shape;
  x: number;
  y: number;
}

// ── Constants ─────────────────────────────────────────────────────────────────
const W = 800;
const H = 600;

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

// Tablero centrado y, a su derecha, la caja de 4×4 de la siguiente pieza.
const BOARD_X = (W - COLS * BLOCK) / 2;
const BOARD_Y = 0;
const NEXT_X = BOARD_X + COLS * BLOCK + 40;
const NEXT_Y = 52;
const NEXT_SIZE = 4 * BLOCK;

// El índice de cada color es el valor de la celda en el tablero.
const COLORS = [
  "",
  "#00f5ff", // I
  "#f5ff00", // O
  "#aa00ff", // T
  "#00ff88", // S
  "#ff006e", // Z
  "#2d7dff", // J
  "#ff7700", // L
];

const PIECES: Shape[] = [
  [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I
  [[2, 2], [2, 2]], // O
  [[0, 3, 0], [3, 3, 3], [0, 0, 0]], // T
  [[0, 4, 4], [4, 4, 0], [0, 0, 0]], // S
  [[5, 5, 0], [0, 5, 5], [0, 0, 0]], // Z
  [[6, 0, 0], [6, 6, 6], [0, 0, 0]], // J
  [[0, 0, 7], [7, 7, 7], [0, 0, 0]], // L
];

const LINE_SCORES = [0, 100, 300, 500, 800];

// Desplazamientos laterales que se prueban al rotar (wall kicks).
const KICKS = [0, -1, 1, -2, 2];

// Teclas del juego: con la partida activa no deben hacer scroll ni pulsar botones.
const GAME_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowDown",
  "ArrowUp",
  "KeyX",
  "Space",
]);

// ── Utils ─────────────────────────────────────────────────────────────────────
function randomPiece(): Piece {
  const source = PIECES[Math.floor(Math.random() * PIECES.length)];
  const shape = source.map((row) => [...row]);
  const x = Math.floor(COLS / 2) - Math.floor(shape[0].length / 2);
  return { shape, x, y: 0 };
}

function rotateCW(shape: Shape): Shape {
  const rows = shape.length;
  const cols = shape[0].length;
  const result = Array.from({ length: cols }, () =>
    new Array<number>(rows).fill(0),
  );
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) result[c][rows - 1 - r] = shape[r][c];
  return result;
}

// Recorre las celdas ocupadas de una pieza.
function forEachCell(
  shape: Shape,
  fn: (col: number, row: number, color: number) => void,
) {
  shape.forEach((cells, r) =>
    cells.forEach((color, c) => {
      if (color) fn(c, r, color);
    }),
  );
}

// ── Partida ───────────────────────────────────────────────────────────────────
export function createCaidaGame(
  canvas: HTMLCanvasElement,
  callbacks: CaidaCallbacks,
): CaidaGame {
  canvas.width = W;
  canvas.height = H;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo obtener el contexto 2D del canvas");
  const ctx: CanvasRenderingContext2D = context;
  // El canvas no entiende var(): se lee la fuente pixel ya resuelta del tema.
  const pixelFont =
    getComputedStyle(canvas).getPropertyValue("--pixel").trim() || "monospace";

  // ── Estado ──────────────────────────────────────────────────────────────────
  const board: number[][] = Array.from({ length: ROWS }, () =>
    new Array<number>(COLS).fill(0),
  );
  let current = randomPiece();
  let next = randomPiece();
  let score = 0;
  let lines = 0;
  let level = 1;
  let dropInterval = 1000;
  let dropAccum = 0;
  let paused = false;
  let gameOver = false;

  let lastStats: CaidaStats | null = null;
  let gameOverSent = false;

  function collide(shape: Shape, ox: number, oy: number) {
    return shape.some((cells, r) =>
      cells.some((color, c) => {
        if (!color) return false;
        const nx = ox + c;
        const ny = oy + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        return ny >= 0 && board[ny][nx] !== 0;
      }),
    );
  }

  const fits = (dx: number, dy: number) =>
    !collide(current.shape, current.x + dx, current.y + dy);

  function ghostY() {
    let dy = 0;
    while (fits(0, dy + 1)) dy++;
    return current.y + dy;
  }

  // ── Acciones ────────────────────────────────────────────────────────────────
  function move(dx: number) {
    if (fits(dx, 0)) current.x += dx;
  }

  function tryRotate() {
    const rotated = rotateCW(current.shape);
    for (const kick of KICKS) {
      if (!collide(rotated, current.x + kick, current.y)) {
        current.shape = rotated;
        current.x += kick;
        return;
      }
    }
  }

  function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every((v) => v !== 0)) {
        board.splice(r, 1);
        board.unshift(new Array<number>(COLS).fill(0));
        cleared++;
        r++; // la fila de arriba ha bajado a esta posición
      }
    }
    if (!cleared) return;
    lines += cleared;
    score += LINE_SCORES[cleared] * level; // nivel anterior a limpiarlas
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
  }

  function lockPiece() {
    forEachCell(current.shape, (c, r, color) => {
      board[current.y + r][current.x + c] = color;
    });
    clearLines();
    current = next;
    next = randomPiece();
    // La pieza nueva no cabe: fin de la partida.
    if (!fits(0, 0)) gameOver = true;
  }

  function softDrop() {
    if (fits(0, 1)) {
      current.y++;
      score += 1;
    } else {
      lockPiece();
    }
  }

  function hardDrop() {
    const gy = ghostY();
    score += (gy - current.y) * 2;
    current.y = gy;
    lockPiece();
  }

  // ── Update ──────────────────────────────────────────────────────────────────
  function update(dt: number) {
    if (gameOver) return;
    dropAccum += dt;
    if (dropAccum < dropInterval) return;
    dropAccum = 0;
    if (fits(0, 1)) current.y++;
    else lockPiece();
  }

  // ── Draw ────────────────────────────────────────────────────────────────────
  function drawBlock(x: number, y: number, color: number, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLORS[color];
    ctx.fillRect(x + 1, y + 1, BLOCK - 2, BLOCK - 2);
    // Brillo superior
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(x + 1, y + 1, BLOCK - 2, 4);
    ctx.globalAlpha = 1;
  }

  function drawBoardBlock(col: number, row: number, color: number, alpha = 1) {
    drawBlock(BOARD_X + col * BLOCK, BOARD_Y + row * BLOCK, color, alpha);
  }

  // Foso: paredes y suelo de neón, abierto por arriba, por donde caen las piezas.
  function drawWell() {
    const left = BOARD_X - 1;
    const right = BOARD_X + COLS * BLOCK + 1;
    const bottom = BOARD_Y + ROWS * BLOCK - 1;

    ctx.fillStyle = "#0a0a0f";
    ctx.fillRect(BOARD_X, BOARD_Y, COLS * BLOCK, ROWS * BLOCK);
    drawGrid();

    ctx.save();
    ctx.strokeStyle = "#00f5ff";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#00f5ff";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(left, BOARD_Y);
    ctx.lineTo(left, bottom);
    ctx.lineTo(right, bottom);
    ctx.lineTo(right, BOARD_Y);
    ctx.stroke();
    ctx.restore();
  }

  function drawGrid() {
    ctx.strokeStyle = "rgba(0,245,255,0.09)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 1; c < COLS; c++) {
      ctx.moveTo(BOARD_X + c * BLOCK, BOARD_Y);
      ctx.lineTo(BOARD_X + c * BLOCK, BOARD_Y + ROWS * BLOCK);
    }
    for (let r = 1; r < ROWS; r++) {
      ctx.moveTo(BOARD_X, BOARD_Y + r * BLOCK);
      ctx.lineTo(BOARD_X + COLS * BLOCK, BOARD_Y + r * BLOCK);
    }
    ctx.stroke();
  }

  function drawNext() {
    ctx.fillStyle = "#8a8fb5";
    ctx.font = `12px ${pixelFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("SIGUIENTE", NEXT_X + NEXT_SIZE / 2, NEXT_Y - 16);
    ctx.strokeStyle = "rgba(0,245,255,0.18)";
    ctx.lineWidth = 2;
    ctx.strokeRect(NEXT_X, NEXT_Y, NEXT_SIZE, NEXT_SIZE);

    const offX = Math.floor((4 - next.shape[0].length) / 2);
    const offY = Math.floor((4 - next.shape.length) / 2);
    forEachCell(next.shape, (c, r, color) => {
      drawBlock(
        NEXT_X + (offX + c) * BLOCK,
        NEXT_Y + (offY + r) * BLOCK,
        color,
      );
    });
  }

  function draw() {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    drawWell();

    board.forEach((cells, r) =>
      cells.forEach((color, c) => {
        if (color) drawBoardBlock(c, r, color);
      }),
    );

    // Al perder se muestra solo el tablero: la pieza nueva no cabe.
    if (!gameOver) {
      const gy = ghostY();
      forEachCell(current.shape, (c, r, color) => {
        drawBoardBlock(current.x + c, gy + r, color, 0.2);
      });
      forEachCell(current.shape, (c, r, color) => {
        drawBoardBlock(current.x + c, current.y + r, color);
      });
    }

    drawNext();
  }

  // ── Avisos a la plataforma ──────────────────────────────────────────────────
  function notify() {
    const lives = gameOver ? 0 : 1;
    if (
      !lastStats ||
      lastStats.score !== score ||
      lastStats.lives !== lives ||
      lastStats.lines !== lines ||
      lastStats.level !== level
    ) {
      lastStats = { score, lives, lines, level };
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
  function handleKeyDown(e: KeyboardEvent) {
    // En pausa o tras el final, el teclado vuelve a ser de la página.
    if (paused || gameOver) return;
    // Con modificadores es un atajo del navegador.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!GAME_KEYS.has(e.code)) return;
    e.preventDefault();

    switch (e.code) {
      case "ArrowLeft":
        move(-1);
        break;
      case "ArrowRight":
        move(1);
        break;
      case "ArrowDown":
        softDrop();
        break;
      case "ArrowUp":
      case "KeyX":
        tryRotate();
        break;
      case "Space":
        // Sin repetición: cada pulsación suelta una sola pieza.
        if (!e.repeat) hardDrop();
        break;
    }
    render();
  }

  // ── Loop principal ──────────────────────────────────────────────────────────
  let lastTime: number | null = null;
  let frame = 0;

  function loop(ts: number) {
    frame = requestAnimationFrame(loop);
    if (paused) return; // el canvas conserva el último fotograma
    const dt = lastTime === null ? 0 : Math.min(ts - lastTime, 100);
    lastTime = ts;
    update(dt);
    render();
  }

  window.addEventListener("keydown", handleKeyDown);
  render();
  frame = requestAnimationFrame(loop);

  return {
    setPaused(value: boolean) {
      if (value === paused) return;
      paused = value;
      // Sin salto de tiempo al reanudar.
      lastTime = null;
    },
    destroy() {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleKeyDown);
    },
  };
}
