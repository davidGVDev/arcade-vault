# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Arcade Vault: plataforma para jugar online y competir por puntos. Actualmente es un esqueleto de Create Next App (solo `app/layout.tsx`, `app/page.tsx`, `app/globals.css`). El README indica que se desarrolla con Spec Driven Design (`/spec` y `/spec-impl`), usando las skills de `Klerith/fernando-skills` (`npx skills@latest add Klerith/fernando-skills`).

## Comandos

- `npm run dev` — servidor de desarrollo (Next.js con Turbopack)
- `npm run build` / `npm run start` — build y servidor de producción
- `npm run lint` — ESLint (v10, flat config en `eslint.config.mjs`)
- No hay framework de tests configurado todavía.

## Next.js: versión con cambios incompatibles

Next.js 16.5.1 + React 19.3. Según `AGENTS.md`, las APIs y convenciones pueden diferir de lo que conoces: **lee la guía relevante en `node_modules/next/dist/docs/`** (`app/`, `architecture/`, `index.md`, `llms.txt`) antes de escribir código y respeta los avisos de deprecación.

## Configuración relevante (`next.config.ts`)

- `cacheComponents: true` y `partialPrefetching: true`: el modelo de caché/renderizado de Cache Components está activo; consulta los docs antes de usar fetch/datos dinámicos en rutas.
- `experimental.agentFeedback: true`: `next dev` reescribe el bloque de feedback en `AGENTS.md`; mantén ese archivo versionado junto con tus cambios.
- Tailwind CSS 4 se integra vía regla de Turbopack (`@tailwindcss/turbopack` para `*.css`), no con PostCSS. Los estilos entran por `@import "tailwindcss"` en `app/globals.css`, con tokens de tema en `@theme inline`.

## Convenciones

- Alias de imports: `@/*` apunta a la raíz del proyecto.
- TypeScript en modo `strict`.
- Fuentes Geist (Sans/Mono) cargadas con `next/font/google` en `app/layout.tsx`.
- Rama actual `master`; la rama principal para PRs es `main`.

## Skills

Usa siempre /front-desing para diseñar la interfaz de usuario.
