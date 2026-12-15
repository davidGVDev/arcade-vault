---
name: catalogo-solo-juegos-reales
description: En main el catálogo (tabla games) solo debe tener juegos implementados y funcionales; el usuario borró a propósito los simulados
metadata:
  node_type: memory
  type: project
  originSessionId: 035a4dd4-d838-4ffe-87fb-334e3a371fcb
  modified: 2026-12-14T15:10:05.242Z
---

En `main` solo deben existir juegos implementados y funcionales. El usuario borró a propósito de la tabla `games` (Supabase remoto, único) los juegos que solo tenían simulación; confirmado el 2026-12-14.

**Why:** no quiere que se ofrezcan juegos simulados en producción.

**How to apply:** no restaurar esas filas ni tratar su ausencia como un error. Una fila se inserta solo cuando se está implementando su juego, y como la base es compartida con `main`, conviene activarla cerca del merge. El `CLAUDE.md` y algunos specs todavía hablan de juegos simulados en el catálogo.
