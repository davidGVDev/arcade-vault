# SPEC 11 — Registro, inicio de sesión y autenticación

> **Estado:** Aprobado
> **Depende de:** SPEC 01 (pantalla de acceso y navegación), SPEC 04 (clientes de Supabase), SPEC 06 (puntuaciones y leaderboard)
> **Fecha:** 2026-12-22
> **Objetivo:** Sustituir la sesión mock por cuentas reales de Supabase Auth (correo, Google y GitHub) con un nombre de usuario único que firma las puntuaciones.

---

## Por qué existe este spec

La sesión es un nombre en `localStorage` y las puntuaciones se guardan con un nombre libre, así que cualquiera puede firmar como cualquiera. El SPEC 04 y el SPEC 06 dejaron la autenticación para más adelante.

---

## Alcance

**Dentro:**

- Registro con usuario, correo y contraseña; inicio de sesión con correo y contraseña. La cuenta queda activa al registrarse, sin confirmar el correo.
- Inicio de sesión con Google y con GitHub.
- Cierre de sesión.
- Tabla `profiles` con un nombre de usuario único y fijo. En las cuentas de Google o GitHub se genera solo.
- Columna `user_id` en `scores`: las partidas con sesión quedan ligadas a la cuenta y firmadas con su usuario.
- Los invitados siguen jugando y guardando con nombre libre, pero no pueden usar el nombre de una cuenta.
- `proxy.ts` para refrescar la sesión.
- `SessionProvider` leyendo la sesión de Supabase. Desaparece `av_user`.
- `/login` con estados de envío y error, y una vista de cuenta cuando ya hay sesión.
- Configuración manual de proveedores en Google Cloud, GitHub y el panel de Supabase (la hace el usuario).
- Actualización de `CLAUDE.md`.
- Ajustes de interfaz diseñados con la skill `/frontend-design`.

**Fuera de alcance (para specs futuros):**

- Confirmación del correo, recuperación y cambio de contraseña.
- SMTP propio y plantillas de correo.
- Cambiar el nombre de usuario, borrar la cuenta o una pantalla de perfil.
- Rutas protegidas: ninguna pantalla exige sesión.
- Distintivo de «cuenta verificada» en los rankings.
- Asignar a una cuenta las puntuaciones guardadas antes como invitado.
- «TU MEJOR MARCA», historial personal y `best`/`plays` calculados.
- Medidas contra trampas, límite de envíos y moderación de nombres.
- Vincular o desvincular proveedores a mano.
- Tests automatizados.

---

## Modelo de datos

```sql
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null unique
             check (username ~ '^[A-Z0-9_]{3,10}$' and username <> 'INVITADO'),
  created_at timestamptz not null default now()
);

alter table public.scores
  add column user_id uuid references public.profiles (id) on delete set null;
```

`INVITADO` queda prohibido como usuario: es el nombre por defecto de los invitados y una cuenta lo bloquearía para todos.

Permisos (RLS activada):

| Tabla | Lectura | Inserción | Actualización y borrado |
| --- | --- | --- | --- |
| `profiles` | Pública, solo `id` y `username` | No (la crea un trigger) | No |
| `scores` | Sin cambios | `game_id`, `name` y `score`; nunca `user_id` | No |

Triggers:

- **`handle_new_user`** (`after insert` en `auth.users`, `security definer`, sin permiso de ejecución para los clientes):
  - Proveedor `email`: usa `raw_user_meta_data ->> 'username'` en mayúsculas. Si falta, no es válido o está ocupado, el registro falla.
  - Google y GitHub: deriva el usuario de `user_name`, `full_name` o `name`, nunca del correo. Quita acentos y caracteres no permitidos y corta a 10. Si quedan menos de 3, usa `JUGADOR`. Si está ocupado o prohibido, añade un número, recortando para no pasar de 10.
- **`set_score_owner`** (`before insert` en `scores`): con sesión, fija `user_id = auth.uid()` y `name` con el usuario de la cuenta, ignorando lo que envíe el cliente.

La política de inserción de `scores` mantiene la condición de `has_leaderboard` y añade: sin sesión, `upper(name)` no puede coincidir con ningún `profiles.username`.

Tipos e interfaces:

```ts
// lib/auth.ts — validación y mensajes, sin dependencias de servidor
export const USERNAME_PATTERN: RegExp;   // ^[A-Z0-9_]{3,10}$
export const PASSWORD_MIN = 8;
export function normalizeUsername(raw: string): string;   // trim y mayúsculas
export function validateSignUp(input: {
  username: string;
  email: string;
  password: string;
}): string | null;   // mensaje de error, o null si es válido
export function validateSignIn(input: {
  email: string;
  password: string;
}): string | null;
export function authErrorMessage(code: string | undefined): string;

// components/session-provider.tsx
export interface SessionUser {
  id: string;
  name: string;   // profiles.username
}
interface SessionContextValue {
  user: SessionUser | null;
  loading: boolean;   // true hasta conocer la sesión
  logout: () => Promise<void>;
}
```

Rutas y archivos:

| Archivo | Contenido |
| --- | --- |
| `proxy.ts` | Refresca la sesión; el `matcher` excluye los archivos estáticos |
| `lib/supabase/proxy.ts` | `updateSession(request)` |
| `app/auth/callback/route.ts` | Canjea el `code` de OAuth por la sesión y redirige a `/`; si falla, a `/login?error=oauth` |

Mensajes de error:

| Situación | Texto |
| --- | --- |
| Correo o contraseña incorrectos | «CORREO O CONTRASEÑA INCORRECTOS» |
| Usuario ocupado | «ESE USUARIO YA EXISTE» |
| Correo ya registrado | «YA HAY UNA CUENTA CON ESE CORREO» |
| Fallo de Google o GitHub | «NO SE PUDO ENTRAR. INTÉNTALO DE NUEVO» |
| Invitado con nombre reservado | «ESE NOMBRE ES DE UN JUGADOR REGISTRADO» |
| Supabase no responde o faltan variables | «SERVICIO NO DISPONIBLE. INTÉNTALO MÁS TARDE» |

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de `proxy`, Route Handlers, autenticación y Cache Components, y consultar la guía vigente de Supabase Auth para Next.js (`search_docs`).

1. **Base de datos.** Escribir la migración (`profiles`, `scores.user_id`, triggers, permisos y políticas), aplicarla con `apply_migration`, versionarla en `supabase/migrations/` y regenerar `database.types.ts`. Verificar: `get_advisors` sin avisos nuevos, `npx tsc --noEmit` pasa y un invitado sigue pudiendo guardar.
2. **Panel de Supabase (usuario).** Desactivar «Confirm email», contraseña mínima de 8, Site URL y Redirect URLs (`http://localhost:3000/auth/callback` y, si hay despliegue, la de producción). Verificar: `/auth/v1/settings` muestra la confirmación desactivada.
3. **Refresco de sesión.** Crear `lib/supabase/proxy.ts` y `proxy.ts`. Sin variables de Supabase, el proxy deja pasar la petición. Verificar: todas las rutas responden igual que antes.
4. **Cuentas con correo.** Crear `lib/auth.ts` y, a la vez, cambiar `SessionProvider` y `AuthForm`: registro (comprobando antes que el usuario esté libre) e inicio de sesión con el cliente de navegador. El formulario pide correo y contraseña al entrar, y además usuario al registrarse. «JUGAR COMO INVITADO» cierra la sesión si la hay. Verificar: registrarse, recargar, cerrar sesión y volver a entrar.
5. **Vista de cuenta y navegación.** Con sesión, `/login` muestra el usuario y «CERRAR SESIÓN». La navegación no muestra «Iniciar Sesión» mientras `loading` es `true`. Verificar: se puede cerrar sesión en escritorio y en móvil.
6. **Puntuaciones.** En el modal de fin de partida, con sesión el nombre es el usuario y no se edita; sin sesión queda como hoy. `saveScore` comprueba el nombre reservado antes de insertar. Verificar: la fila de un usuario tiene `user_id`; la de un invitado, `null`.
7. **Google y GitHub (usuario + código).** El usuario crea las apps OAuth y activa los proveedores en el panel. Conectar los dos botones con `signInWithOAuth` y crear `app/auth/callback/route.ts`. Verificar: entrar con cada proveedor crea un perfil con usuario válido.
8. **Cierre.** Actualizar `CLAUDE.md`. Verificar: `npm run build` y `npm run lint` pasan.

---

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores, también sin las variables de Supabase.
- [ ] Registrarse con usuario, correo y contraseña deja la sesión iniciada sin pedir confirmación.
- [ ] La sesión se mantiene al recargar y al cerrar y abrir el navegador.
- [ ] Iniciar sesión con correo y contraseña funciona, y con datos erróneos muestra el mensaje de la tabla.
- [ ] Un usuario de 2 caracteres, de 11, con espacios o `INVITADO` se rechaza, también llamando a la API directamente.
- [ ] Dos cuentas no pueden tener el mismo usuario, aunque difieran en mayúsculas.
- [ ] Una contraseña de 7 caracteres se rechaza.
- [ ] Entrar con Google y con GitHub crea la cuenta la primera vez y la reutiliza las siguientes.
- [ ] Un nombre de proveedor ocupado produce un usuario distinto y válido.
- [ ] Cancelar en Google o GitHub vuelve a `/login` con el mensaje de error.
- [ ] «CERRAR SESIÓN» funciona en escritorio y en móvil, y la navegación se actualiza sin recargar.
- [ ] Una puntuación guardada con sesión tiene `user_id` y el usuario de la cuenta, aunque la petición envíe otro nombre.
- [ ] Con la clave publicable no se puede fijar `user_id`, ni insertar, actualizar o borrar en `profiles`.
- [ ] Un invitado guarda con un nombre libre, y no puede guardar con el de una cuenta, en mayúsculas o minúsculas.
- [ ] Las puntuaciones anteriores siguen visibles.
- [ ] Ningún correo es legible desde `profiles` ni desde los rankings.
- [ ] No quedan referencias a `av_user`.
- [ ] No se añade ninguna clave secreta ni `service_role` al repositorio.

---

## Decisiones tomadas y descartadas

- **Sí:** correo y contraseña, Google y GitHub. Decisión del usuario.
- **Sí:** entrar con correo. Decisión del usuario.
- **No:** entrar con nombre de usuario. Obligaría a traducirlo a correo en el servidor.
- **Sí:** sin confirmación de correo ni recuperación de contraseña. Decisión del usuario; evita depender de SMTP.
- **Sí:** los invitados juegan y guardan. Decisión del usuario.
- **Sí:** usuario único y fijo. Decisión del usuario.
- **Sí:** usuario generado en Google y GitHub. Decisión del usuario.
- **No:** pantalla para elegirlo tras el primer acceso.
- **Sí:** reservar los nombres de cuenta frente a invitados. Decisión del usuario.
- **Sí:** la base de datos impone usuario, dueño y reserva. La Server Action y la API pública quedan cubiertas por la misma regla.
- **Sí:** registro e inicio de sesión con el cliente de navegador. Así `onAuthStateChange` actualiza la interfaz sin recargar.
- **No:** Server Actions para autenticar. El cliente de navegador no se enteraría del cambio de cookies.
- **Sí:** `proxy.ts`, descartado en el SPEC 04 hasta que hubiera autenticación.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Sin confirmar el correo, alguien puede registrarse con el correo de otra persona. Si esa persona entra después con Google o GitHub, Supabase puede unirla a esa cuenta, y quien la creó conserva la contraseña. | Riesgo aceptado mientras la cuenta solo guarde puntuaciones. Se revisa antes de guardar datos personales, junto con la confirmación de correo. |
| Quien olvida la contraseña no puede recuperarla. | Riesgo aceptado hasta el spec de recuperación. |
| El mensaje de correo ya registrado revela qué correos tienen cuenta. | Riesgo aceptado. |
| Un usuario nuevo puede coincidir con puntuaciones antiguas de invitado. | Se conservan sin `user_id`; se borran desde el panel si molestan. |
| Un invitado puede imitar un nombre con espacios o caracteres parecidos. | La reserva solo cubre coincidencias exactas sin distinguir mayúsculas. |
| Dos registros simultáneos con el mismo usuario. | La restricción `unique` rechaza el segundo. |
| Un fallo en `handle_new_user` impide todos los registros. | Pasos 4 y 7 prueban los tres proveedores. |
| Llamar a Supabase dentro de `onAuthStateChange` puede bloquear el cliente. | La lectura del perfil se difiere fuera del callback. |
| La sesión caduca durante una partida y el guardado se hace como invitado. | La reserva lo rechaza con su mensaje; tras volver a entrar se puede reintentar. |
| Sin las apps OAuth configuradas, los botones sociales fallan. | El paso 7 no se da por terminado sin probar ambos. |
