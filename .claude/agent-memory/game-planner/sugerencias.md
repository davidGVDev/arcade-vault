---
name: sugerencias
description: ToDo de juegos de Arcade Vault: implementados, sugeridos pendientes y descartados
metadata:
  type: project
---

# ToDo de juegos

Última actualización: 2026-12-15. Marca `[x]` al implementar un juego y mueve su línea a «Implementados». El usuario decide cuál sigue y redacta el spec con `/game`.

Notas comunes a las sugerencias: canvas/TS sin assets, sin usar `P` (pausa), sin cambio de esquema (categorías válidas en `games.cat`: ARCADE, PUZZLE, SHOOTER, VERSUS).

## Implementados

- [x] **Asteroids** — arcade de disparos (spec 05)
- [x] **Caída** — puzzle de piezas, portado de Tetris (spec 07)
- [x] **Bloque Buster** — rompe-bloques, portado de Arkanoid (spec 08)
- [x] **Serpentina** — Snake, diseño propio; reglas en `specs/09-juego-serpentina.md` (spec 09)

## Pendientes (sugeridos)

Marcados con ⭐ los recomendados de cada categoría.

### Arcade clásico
- [ ] ⭐ **Glotón** — laberinto con persecución tipo Pac-Man. Coste medio-alto. Su id coincide con un simulado borrado a propósito: sería un motor real nuevo y el spec decide si reutiliza el id.
- [ ] **Ranaria** — cruce de carriles tipo Frogger. Coste bajo-medio, alternativa barata. Mismo aviso de id que Glotón.
- [ ] **Enjambre** — Space Invaders + Galaga. SHOOTER, solapa con Asteroids.
- [ ] **Escudo Urbano** — defensa antimisiles tipo Missile Command.
- [ ] **Ciempiés** — tipo Centipede.

### Puzzle y lógica
- [ ] ⭐ **Racha de Gemas** — match-3 de 90 s con cascadas.
- [ ] **Desplome** — eliminar grupos tipo SameGame. Coste bajo.
- [ ] **Fusión** — tiles deslizantes tipo 2048. Limitar movimientos o tiempo.
- [ ] **Detector** — Buscaminas arcade. Puntuar por casillas y tableros, no por tiempo.

### Plataformas y habilidad
- [ ] ⭐ **Ascenso** — saltar entre plataformas hacia arriba tipo Doodle Jump.
- [ ] **Corredor Neón** — runner infinito. Coste bajo.
- [ ] **Aleteo** — estilo Flappy. Barato pero poco profundo.
- [ ] **Autopista 88** — carreras esquivando tráfico.
- [ ] **Vanguardia** — shooter vertical con scroll. Solapa con Asteroids.

### Casual y reflejos
- [ ] ⭐ **Martillazo** — golpear topos, rondas de 60 s. Coste bajo.
- [ ] **Eco Neón** — memoria de secuencias tipo Simon.
- [ ] **Parejas Relámpago** — memoria de parejas contrarreloj.
- [ ] **Torre Neón** — apilar bloques con un botón. Puede solapar con Aleteo y Ascenso.
- [ ] **Bastión** — tower defense mini. Coste alto.

## Descartados

- ~~Pong~~ — sin puntuación comparable
- ~~Tríada~~ — demasiado parecido a Caída
- ~~Sokoban~~ — sin puntuación natural
- ~~Clicker~~ — sin final claro y fácil de inflar con autoclicker
- ~~Variantes de Breakout~~ — repiten Bloque Buster
