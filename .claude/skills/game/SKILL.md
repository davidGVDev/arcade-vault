---
name: game
description: Redacta el spec de un juego real nuevo para Arcade Vault (portado de references/started-games o diseñado desde cero) con su leaderboard y su integración en la plataforma. No escribe código; se implementa después con /spec-impl.
disable-model-invocation: true
argument-hint: '<ruta en references/started-games o descripción del juego>'
allowed-tools: Read, Glob, Grep, Write, AskUserQuestion, Bash(ls:*), Bash(cat:*), Bash(date:*)
---

# /game — Spec de un juego nuevo

## Contexto de la sesión

Fecha de hoy (úsala en la cabecera del spec, no la adivines):
!`date +%F`

Specs existentes:
!`ls specs/ 2>/dev/null || echo "No existe la carpeta specs/"`

Juegos de referencia:
!`ls references/started-games/ 2>/dev/null || echo "No hay juegos de referencia"`

Migraciones:
!`ls supabase/migrations/ 2>/dev/null || echo "No hay migraciones"`

Registro de motores:
!`ls components/game-registry.tsx 2>/dev/null || echo "sin registro"`

---

Esta skill **no escribe código ni migraciones**. Produce un único archivo, `specs/NN-juego-<id>.md`, siguiendo el método de `/spec` y el patrón de los juegos ya integrados.

Archivos de apoyo, en la misma carpeta que esta skill:

- `contract.md`: el contrato técnico que cumple todo juego real.
- `spec-template.md`: el esqueleto del spec.

Responde en el idioma del usuario. Los specs del repo están en español.

## Fases

Síguelas en orden. No saltes la fase de preguntas.

### 1. Contexto

1. Lee `CLAUDE.md`, `specs/05-juego-asteroids.md`, `specs/06-leaderboard-y-tabla-de-juegos.md` y los dos specs más recientes.
2. Lee `contract.md` y `spec-template.md`.
3. Lee las migraciones de `supabase/migrations/` para conocer las filas actuales de `games`: `id`, `cover`, `sort_order` y `has_leaderboard`. Una migración posterior puede haber cambiado las filas iniciales.

### 2. Origen del juego

Si `$ARGUMENTS` está vacío, pide una descripción de una sola frase o la carpeta de referencia.

**Si apunta a una carpeta de `references/started-games/`:** lee `game.js`, `index.html`, los archivos auxiliares (`levels.js`, `assets/`, `style.css`) y su `CLAUDE.md`. Ese `CLAUDE.md` solo describe el prototipo: sus skills, specs y flujo de trabajo no aplican aquí. Extrae:

- Resolución del canvas (y si usa más de un canvas, como la vista previa de la siguiente pieza).
- Estadísticas: puntuación, vidas, líneas, nivel u otras.
- Controles.
- Marcadores, overlays y menús que la plataforma sustituye.
- Assets y sonidos.
- Reglas de puntuación y condiciones de fin de partida.

**Si es una descripción libre:** diseña un juego original y no pidas referencia. Si la petición es recrear un juego comercial concreto, dilo y propón uno original del mismo género, con nombre, arte y niveles propios.

### 3. Preguntas

Pregunta en bloques de 3 a 5 con `AskUserQuestion`, con tu recomendación primero. No preguntes lo que ya responde el prototipo o el contrato.

- **Catálogo:** si hay una entrada simulada equivalente (p. ej. Tetris → `caida`, Arkanoid → `bloque-buster`), pregunta si se sustituye o se crea una fila nueva. No decidas por tu cuenta. Confirma `id`, `title`, `short`, `long`, `cat`, `color`, `cover` (una clase `cover-*` existente o una nueva), `best`, `plays` y `sort_order`; puedes proponerlos todos juntos.
- **HUD:** qué estadísticas se muestran además de la puntuación, sus valores iniciales y su formato.
- **Controles:** teclas, texto del aviso de teclado y si `P` choca con algún control del juego.
- **Alcance:** sonido, assets, mecánicas extra y controles táctiles: qué entra y qué queda fuera.
- **Pantalla:** resolución lógica y cómo encaja en la pantalla CRT 4:3 si el juego usa otra relación de aspecto.

Deja de preguntar cuando puedas responder sin suponer nada:

1. ¿Qué archivos aparecen o cambian?
2. ¿Cuál es el primer paso ejecutable y cuál el último?
3. ¿Cómo se verifica que está terminado?

Si el juego exige cambiar el esquema de la base de datos (una columna o tabla nueva) o algo que no cabe en una frase de objetivo, propón dividirlo en dos specs.

### 4. Escribir el spec

1. Usa `spec-template.md`. Sustituye todos los huecos `<...>` y elimina las líneas que no apliquen.
2. Número: el más alto de `specs/` más uno, con dos dígitos. Nombre: `specs/NN-juego-<id>.md`.
3. Estado `Borrador`. Fecha: la de la sesión.
4. Depende de SPEC 05 y SPEC 06. Si el registro de motores ya existe, añade el spec que lo creó y elimina el paso que lo crea.
5. Escribe el archivo sin pedir permiso. Solo pregunta si ya existe.
6. Confirma la ruta y recuerda los siguientes pasos: revisarlo, cambiar el estado a `Aprobado` y ejecutar `/spec-impl NN-juego-<id>`. **Detente ahí.**

## Reglas duras

- Nunca escribas código, migraciones ni cambios en la base de datos.
- Nunca modifiques `references/`.
- Nunca asumas decisiones que el usuario no haya confirmado.
- Nunca marques el spec como `Aprobado`.
