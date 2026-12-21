---
name: spec-impl-game
description: Implementa el spec aprobado de un juego igual que /spec-impl y, al terminar, lanza en secuencia (nunca en paralelo) los agentes skin-designer y mobile-porter para ese juego, pidiendo confirmación antes de cada uno.
disable-model-invocation: true
argument-hint: <NN-spec-name>
allowed-tools: Read, Glob, Grep, Edit, Write, AskUserQuestion, Agent, Bash(git status:*), Bash(git branch:*), Bash(git checkout:*), Bash(git log:*), Bash(git diff:*), Bash(git stash:*), Bash(git add:*), Bash(git commit:*), Bash(git show:*), Bash(cat:*), Bash(ls:*)
---

# /spec-impl-game — Implementa un spec de juego + skins + mobile

Variante de `/spec-impl` para juegos reales nuevos. La implementación es **exactamente la de `/spec-impl`**; este comando solo añade, al final, dos agentes que se lanzan **uno después del otro**: `skin-designer` y luego `mobile-porter`.

## Contexto de la sesión

Estado actual del repositorio:
!`git status --short`

Rama actual:
!`git branch --show-current`

Specs disponibles:
!`ls specs/ 2>/dev/null || echo "La carpeta specs/ no existe"`

Configuración del flujo:
!`cat specs/.spec-config.yml 2>/dev/null || echo "Sin archivo de config — valores por defecto: AutoCreateBranch: true, AutoCommitSteps: false"`

---

## Instrucciones

El argumento recibido es: `$ARGUMENTS`

### Parte A — Implementación (idéntica a /spec-impl)

1. Lee `.claude/skills/spec-impl/SKILL.md` con la herramienta Read.
2. Sigue sus **fases 1 a 4 al pie de la letra**, usando el mismo `$ARGUMENTS` y el contexto de sesión de arriba: identificar el spec, validar que su estado significa «Aprobado», comprobar el árbol de trabajo, crear/cambiar a la rama `spec-NN-slug` según `AutoCreateBranch`, mostrar el resumen del spec e implementar paso a paso con pausas, respetando `AutoCommitSteps`.
3. No dupliques ni resumas esas reglas: la fuente de verdad es `/spec-impl`. Si ese archivo cambia, este comando hereda el cambio.
4. **Bloqueos heredados:** si `/spec-impl` se detiene (spec no aprobado, falta de spec, ambigüedad sin resolver, usuario que no confirma…), este comando se detiene también. **No lances ningún agente** mientras la implementación no haya terminado todos los pasos del plan.

### Parte B — Agentes posteriores

Solo cuando `/spec-impl` haya llegado a su mensaje final («✅ All steps of the plan are implemented»):

**B0. Identifica el juego.** Extrae del spec el `id` del juego (el de la ruta `/juegos/<id>` y de `components/game-registry.tsx`). Comprueba que está en el registro. Si no puedes determinarlo con certeza, pregunta al usuario. Un solo juego por ejecución.

**B1. `skin-designer`.** Pregunta con AskUserQuestion si lanzas `skin-designer` para `<id>`. Si acepta:

- Usa la herramienta Agent con `subagent_type: "skin-designer"`, **en primer plano** (sin `run_in_background`).
- Prompt: nombra el juego `<id>`, el spec implementado y la rama activa; pide que audite e implemente solo las skins que falten de ese juego (clásico, neón, retro), sin tocar otros juegos y sin hacer commits.
- Espera a que termine. Resume su resultado: tabla juego × skin, archivos tocados, ratios de contraste y resultado de `tsc`/`lint`/`build`.

**B2. `mobile-porter`.** Solo **después** de que `skin-designer` haya terminado (o de que el usuario lo haya rechazado). Pregunta con AskUserQuestion si lanzas `mobile-porter` para `<id>`. Si acepta:

- Usa Agent con `subagent_type: "mobile-porter"`, también en primer plano.
- Prompt: indica el juego `<id>` y si `skin-designer` ya se ejecutó (para que cablee la skin real en lugar de `classic` + `onSkinChange` vacío). Un solo juego, sin commits.
- Espera a que termine y resume su salida (juego portado, archivo modificado, `keyMap`, notas).

**Reglas de la Parte B:**

- **Nunca** lances los dos agentes en la misma respuesta ni en segundo plano: el segundo depende de que el primero haya terminado.
- Si un agente falla o informa errores de `tsc`/`lint`/`build`, para, muestra la salida y pregunta si continuar con el siguiente.
- Si el usuario rechaza un agente, no insistas: pasa a preguntar por el otro.
- Los agentes tampoco hacen commits, salvo que `AutoCommitSteps` sea `true` o el usuario lo pida.

### Cierre

Termina con un resumen breve en español: pasos implementados, qué agentes se ejecutaron (o se saltaron) y archivos tocados. Recuerda:

```
Siguiente paso: revisa el diff completo, verifica uno a uno los criterios de aceptación
del spec y, si todos pasan, cambia su estado a «Implementado» antes de fusionar la rama.
Prueba manual: npm run dev → /juegos/<id>/jugar (skins y, en viewport 390 px, el gamepad).
```

---

## Resumen del comportamiento esperado

```
/spec-impl-game 11-juego-nuevo

  Parte A  →  Igual que /spec-impl (fases 1–4), incluidas pausas entre pasos
  Parte B  →  Pregunta → skin-designer (espera a que acabe)
           →  Pregunta → mobile-porter (después, nunca en paralelo)
  Cierre   →  Resumen + recordatorio de verificar criterios de aceptación

/spec-impl-game 12-otro  (estado: Borrador)

  Parte A  →  /spec-impl se detiene en la fase 2 con su mensaje de error
  Parte B  →  No se ejecuta
```
