# SPEC 04 — Integración base de Supabase

> **Estado:** Implementado
> **Depende de:** SPEC 03 (`.env.example` ya creado)
> **Fecha:** 2026-12-12
> **Objetivo:** Dejar Supabase integrado en la aplicación, con clientes de navegador y de servidor conectados al proyecto remoto, sin tablas ni autenticación.

---

## Por qué existe este spec

Los próximos specs necesitarán persistencia y usuarios reales. Separar la integración de esos cambios permite fijar aquí las dependencias, las variables de entorno y la forma de crear los clientes. Ninguna pantalla cambia.

---

## Alcance

**Dentro:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr`.
- Cliente de navegador en `lib/supabase/client.ts`.
- Cliente de servidor en `lib/supabase/server.ts`, con las cookies de `next/headers`.
- Lectura y validación de las variables de entorno en `lib/supabase/env.ts`.
- Variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, documentadas en `.env.example` y rellenadas en `.env.local`.
- Prueba temporal de conexión contra el proyecto remoto, sin dejar código de prueba en el repositorio.

**Fuera de alcance (para specs futuros):**

- Tablas, migraciones, políticas RLS y datos.
- Autenticación: registro, inicio de sesión y sustitución del `SessionProvider` actual.
- `proxy.ts` para refrescar la sesión.
- Cliente de administración con clave secreta o `service_role`.
- Tipos generados de la base de datos.
- Supabase CLI, entorno local con Docker y carpeta `supabase/`.
- Ruta de diagnóstico o health check.
- Storage, Realtime y Edge Functions.
- Cualquier cambio en pantallas o componentes existentes.

---

## Modelo de datos

Esta funcionalidad no introduce estructuras de datos ni persistencia. Solo define la interfaz de acceso a Supabase.

```ts
// lib/supabase/env.ts
export function getSupabaseEnv(): { url: string; publishableKey: string };
```

```ts
// lib/supabase/client.ts  (componentes de cliente)
export function createClient(): SupabaseClient;
```

```ts
// lib/supabase/server.ts  (Server Components, Server Actions, Route Handlers)
export async function createClient(): Promise<SupabaseClient>;
```

Variables de entorno:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
```

Convenciones:

- El proyecto remoto es el configurado en `.mcp.json` (`project_ref=lstlrpgsvolzgjlcenlc`).
- Las dos variables son públicas por diseño y llevan el prefijo `NEXT_PUBLIC_`.
- `env.ts` las lee con la forma literal `process.env.NEXT_PUBLIC_...`, porque Next.js no sustituye en el cliente los accesos dinámicos.
- Si falta una variable, `getSupabaseEnv` lanza un error que la nombra.
- La validación ocurre al crear un cliente, nunca al importar el módulo.
- Cada llamada a `createClient` del servidor crea una instancia nueva; no se guarda en una variable global.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de variables de entorno (`app/guides/environment-variables.md`), de `cookies()` y de Cache Components. Consultar también la guía vigente de Supabase para Next.js (herramienta `search_docs` del MCP).

1. Instalar las dependencias (`npm install @supabase/supabase-js @supabase/ssr`). Verificar: `npm run build` pasa.
2. Añadir a `.env.example` las dos variables, vacías y con un comentario. Rellenar `.env.local` con la URL y la clave publicable del proyecto (MCP `get_project_url` y `get_publishable_keys`). Verificar: `git status` no muestra `.env.local`.
3. Crear `lib/supabase/env.ts` con `getSupabaseEnv`. Verificar: `npm run build` pasa.
4. Crear `lib/supabase/client.ts` con `createBrowserClient`. Verificar: `npm run build` pasa.
5. Crear `lib/supabase/server.ts` con `createServerClient` y los adaptadores `getAll` y `setAll` de cookies. `setAll` ignora el error de escritura que se produce desde un Server Component. Verificar: `npm run build` y `npm run lint` pasan.
6. Probar la conexión con una petición temporal a `<URL>/auth/v1/settings` usando la clave publicable en la cabecera `apikey`. Verificar: responde `200`. No se versiona ningún script.

---

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `package.json` incluye `@supabase/supabase-js` y `@supabase/ssr` en `dependencies`.
- [ ] Existen `lib/supabase/env.ts`, `lib/supabase/client.ts` y `lib/supabase/server.ts`.
- [ ] La petición a `<URL>/auth/v1/settings` con la clave publicable de `.env.local` responde `200`.
- [ ] Sin las variables de Supabase, `npm run build` sigue terminando sin errores.
- [ ] Sin una de las variables, `getSupabaseEnv()` lanza un error que incluye el nombre de esa variable.
- [ ] `.env.example` lista las dos variables sin valores reales y `.env.local` no está versionado.
- [ ] Ningún archivo versionado contiene la contraseña de la base de datos ni una clave secreta.
- [ ] El proyecto remoto sigue sin tablas ni migraciones nuevas.
- [ ] El repositorio no contiene `proxy.ts`, carpeta `supabase/` ni rutas de prueba.
- [ ] No cambia ningún archivo de `app/` ni de `components/`.

---

## Decisiones tomadas y descartadas

- **Sí:** clientes de navegador y de servidor. Decisión del usuario; es el patrón para App Router y evita rehacerlo con la autenticación.
- **No:** un único cliente con `@supabase/supabase-js`. No gestiona la sesión por cookies en el servidor.
- **No:** `proxy.ts`. Decisión del usuario; solo aporta con autenticación.
- **Sí:** prueba de conexión temporal. Decisión del usuario; no deja código ni endpoints públicos.
- **No:** ruta `/api/health/supabase`. Sería pública y nadie la consume todavía.
- **No:** Supabase CLI ni agent skill. Decisión del usuario; este spec solo cubre la integración.
- **Sí:** clave publicable (`sb_publishable_...`). Es la recomendada para clientes.
- **No:** clave `anon` heredada. Es el formato anterior.
- **Sí:** error explícito cuando falta configuración. Es más fácil de diagnosticar que un fallo de red posterior.
- **No:** usar `SUPABASE_PASS`. La variable ya está en `.env.local`, pero los clientes no necesitan la contraseña de la base de datos.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Los clientes no los usa ninguna pantalla y un error de uso no aparecería todavía. | La compilación valida los tipos y la prueba temporal valida URL y clave. El primer spec con datos los ejercita. |
| Con `cacheComponents: true`, `cookies()` hace dinámico al componente que use el cliente de servidor. | El spec que lo consuma debe envolverlo en `<Suspense>`. Se anota en un comentario de `server.ts`. |
| La clave publicable llega al navegador y en el futuro habrá tablas sin protección. | Todo spec que cree tablas debe activar RLS y definir sus políticas. |
| Confundir la clave secreta con la publicable y exponerla. | Este spec no usa ninguna clave secreta y hay un criterio de aceptación específico. |

---

## Qué **no** está en este spec

- Tablas, migraciones, RLS o datos.
- Autenticación y `proxy.ts`.
- Supabase CLI o entorno local.
- Cambios en la interfaz.

Cada uno de estos puntos, si se aborda, tendrá su propio spec.
