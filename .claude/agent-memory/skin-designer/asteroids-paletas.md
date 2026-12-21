---
name: asteroids-paletas
description: Paletas de Asteroids por skin (clásico/neón/retro), su motivo y ratios de contraste medidos el 2026-12-21
metadata:
  type: project
---

Asteroids tiene las 3 skins desde el 2026-12-21. Ratios medidos con `contrastRatio` contra el fondo de cada skin.

**Clásico** (colores originales del port, intocables): fondo #000; nave, rocas, balas y chispas #fff (21:1); power-up y texto #0ff (16,75:1); propulsor rgba(255,130,0,.85) (6,22:1). Sin decoración. El rombo del power-up usa el `lineJoin` por defecto (miter): no fijarlo a la paleta o clásico cambia.

**Neón**: fondo #05040d (L=0,0015). Nave cian #00f5ff 15,06:1; rocas y chispas magenta #ff006e 5,32:1 (el más bajo, sigue ≥ 3); balas amarillo #f5ff00 18,63:1; power-up y texto verde #00ff88 15,21:1; propulsor amarillo 13,24:1. Rejilla cian α 0,1 cada 40 px = 1,16:1. Glow 8, sin glow en chispas.
**Why:** mapea los 4 tokens de globals.css a los 4 roles de juego para que cada rol tenga su color.

**Retro**: fósforo verde + ámbar. Fondo #030c05 (L=0,0029). Nave #9dffb0 16,40:1; rocas y chispas #33dd5c 10,99:1; balas cuadradas #c8ffd4 17,67:1; power-up, texto y propulsor ámbar #ffb000 10,83:1 / 7,91:1. Scanlines #33ff66 α 0,08 cada 4 px = 1,14:1. Sin glow, lineJoin miter.
**Why:** el ámbar es el único acento: power-up y rocas tienen luminancia casi igual (1,02:1), así que se distinguen por tono y forma (rombo + «3x»), no por brillo.

**How to apply:** al tocar estas paletas, vuelve a medir; la rejilla con α 0,06/0,05 daba 1,08:1 y apenas se veía. Relacionado: [[skins-infraestructura]].
