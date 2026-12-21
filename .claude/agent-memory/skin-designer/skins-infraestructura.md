---
name: skins-infraestructura
description: Decisiones de diseño del sistema de skins (flag hasSkins, selector, marco CRT, medición) y estado por juego
metadata:
  type: project
---

Estado al 2026-12-21: Asteroids y Ranaria tienen skins. Caída, Bloque Buster y Serpentina tienen `hasSkins: false` en el registro y no muestran el selector.

Decisiones no evidentes:
- `hasSkins` en `GameDefinition` es requerido (no opcional) para que cada juego declare su estado; cuando todos estén en `true` se puede retirar.
  **Why:** mostrar chips que no hacen nada en juegos sin paleta sería engañoso.
- Selector «Pantalla» alineado a la derecha entre HUD y CRT, con una muestra de 10 px por skin (blanco/negro, cian con halo magenta, verde con scanlines). Las muestras son genéricas, no por juego.
- El marco CRT cambia solo en neón (halo magenta) y retro (halo verde) vía `.crt[data-skin]`; clásico no tiene reglas para que el marco quede idéntico.
- `setSkin` repinta el fotograma si el juego está en pausa (si no, el cambio no se vería hasta reanudar).
- Medición: Node 26 ejecuta TS directamente; el script del scratchpad importa `lib/skins.ts` y `lib/<juego>/skins.ts` reales. Por eso `lib/<juego>/skins.ts` solo debe tener `import type` de `@/lib/skins` (el alias no resuelve en Node, pero los imports de tipo se borran).

**How to apply:** para Caída, Bloque Buster y Serpentina, seguir el modelo de [[asteroids-paletas]] y poner `hasSkins: true` al terminar.

Para comprobar que clásico no cambia: transpilar el motor de `HEAD` y el nuevo, ejecutarlos en Edge headless con `requestAnimationFrame` manual y las mismas teclas, y comparar `getImageData`. Funciona sin dependencias nuevas.
