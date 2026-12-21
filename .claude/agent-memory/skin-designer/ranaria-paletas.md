---
name: ranaria-paletas
description: Paletas de Ranaria por skin (clásico/neón/retro), su motivo, ratios medidos el 2026-12-21 y fallos conocidos de clásico
metadata:
  type: project
---

Ranaria tiene las 3 skins desde el 2026-12-21. El tablero tiene 5 fondos (HUD, carretera, río, isla, nido): cada elemento se mide contra el suyo y la rana, además, contra troncos y nenúfares.

**Clásico** (colores originales, sin cambios; comprobado píxel a píxel contra el motor anterior). No cumple y se informó sin tocarlo: rana/nenúfar 1,79:1 (criterio más estricto que el de CLAUDE.md, que solo pide contraste con el fondo), juncos/río 1,75:1 y nenúfar hundido/río 1,66:1 (decoración ≤ 1,6). Mínimo jugable contra el fondo: tronco/río 3,33:1. Texto 16,42:1.

**Neón**: rana verde (≥ 13,69:1), nidos amarillos (17,70:1), tráfico magenta/amarillo/naranja/cian/azul (≥ 5,27:1), texto cian 15,05:1. Mínimo: tronco/río 3,28:1.
**Why:** troncos (#8038e0) y nenúfares (#007c92) son oscuros a propósito, con nervios brillantes: solo un cuerpo de luminancia ~0,11-0,21 da a la vez ≥ 3:1 con el río y con la rana encima (4,39 y 3,64).

**Retro**: verde = lo que sostiene a la rana, ámbar = tráfico y nidos. Rana ≥ 14,20:1; vehículos ≥ 4,69:1; tronco/río 3,50:1; texto 16,40:1; rana/nenúfar 4,00:1.
**Why:** los ojos son verde medio con pupila oscura; con ojos oscuros sobre cuerpo claro de bloques, la rana parecía un marciano de un juego comercial (prohibido). No volver a oscurecerlos.

**How to apply:** al tocar estas paletas, vuelve a medir. Relacionado: [[skins-infraestructura]], [[asteroids-paletas]].
