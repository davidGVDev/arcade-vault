# SPEC 03 — Página «Acerca de» en `/about` con formulario de contacto por Resend

> **Estado:** Implementado
> **Depende de:** SPEC 01 (Nav, Footer, estilos base) y SPEC 02 (`Reveal`, enlace «Acerca de» deshabilitado en el Nav)
> **Fecha:** 2026-12-08
> **Objetivo:** Implementar la pantalla «Acerca de» de `references/templates/home-about/about.jsx` en `/about` y hacer que su formulario de contacto envíe un correo real con Resend mediante una Server Action.

---

## Por qué existe este spec

El SPEC 02 dejó «Acerca de» deshabilitado en el Nav y fuera de alcance. La plantilla `references/templates/home-about/about.jsx` simula el envío del formulario (solo cambia de estado). Este spec porta la pantalla con fidelidad y sustituye esa simulación por un envío real: es la primera integración con un servicio externo del proyecto, por eso las decisiones de secretos, validación y errores se fijan aquí.

---

## Alcance

**Dentro:**

- Nueva ruta `/about` con la pantalla de `about.jsx`: hero «ACERCA DE ARCADE VAULT» con misión y tres destacados (con `HighlightIcon`), banner divisor de píxeles y sección «CONTÁCTANOS» con tarjetas de consejos (`tip-led`) y formulario.
- Formulario con campos NOMBRE, CORREO ELECTRÓNICO y MENSAJE, validación en cliente de campos obligatorios con la animación `shake` de la plantilla, y terminal de éxito «VAULT-OS // TERMINAL» con «ENVIAR OTRO MENSAJE».
- Server Action `sendContactMessage` que valida los datos en el servidor y envía el correo con el SDK `resend`.
- Estado de error en el formulario cuando el envío falla: mensaje visible, datos conservados y botón reutilizable. El terminal de éxito solo aparece con envío confirmado por Resend.
- Estado de «enviando» en el botón (deshabilitado mientras la acción está pendiente).
- Variables de entorno `RESEND_API_KEY`, `CONTACT_TO_EMAIL` y `CONTACT_FROM_EMAIL`, documentadas en `.env.example`.
- Nav (desktop y panel móvil): «Acerca de» pasa de deshabilitado a enlace a `/about`, con estado activo en esa ruta.
- Portar a `app/globals.css` el bloque `ABOUT PAGE` de `references/templates/home-about/styles.css` (desde la línea 1071).
- Reutilizar `components/home/reveal.tsx` del SPEC 02 para la aparición al hacer scroll.
- Metadatos de `/about`.
- Interfaz diseñada con la skill `/frontend-design` (regla del `CLAUDE.md`), respetando fielmente la plantilla.

**Fuera de alcance (para specs futuros):**

- Protección anti-spam: honeypot, CAPTCHA y rate limiting. Se mantiene solo la validación de la plantilla.
- Verificar un dominio propio en Resend; en desarrollo se usa el remitente de pruebas de Resend.
- Correo de confirmación o respuesta automática al usuario.
- Guardar los mensajes en base de datos o historial.
- Plantillas de correo con React Email; el cuerpo es texto plano.
- Pantalla de administración para leer mensajes.
- Tests automatizados e internacionalización.
- Cambios en el home, la biblioteca, el detalle, el reproductor, `/login` y `/salon`.

---

## Modelo de datos

```ts
// lib/contact.ts
export const CONTACT_LIMITS = { name: 60, email: 120, message: 2000 } as const;

export interface ContactInput {
  name: string;
  email: string;
  message: string;
}

export type ContactResult =
  | { ok: true; name: string }          // name ya normalizado (trim)
  | { ok: false; error: ContactError };

export type ContactError =
  | "INVALID_INPUT"                      // campos vacíos, correo inválido o longitud excedida
  | "NOT_CONFIGURED"                     // faltan variables de entorno
  | "SEND_FAILED";                       // Resend devolvió error o lanzó excepción

export function validateContact(input: ContactInput): ContactError | null;
```

```ts
// app/about/actions.ts  ("use server")
export async function sendContactMessage(input: ContactInput): Promise<ContactResult>;
```

Variables de entorno (solo servidor, nunca `NEXT_PUBLIC_`):

```bash
RESEND_API_KEY=re_xxx                         # clave de API de Resend
CONTACT_TO_EMAIL=tu-bandeja@ejemplo.com       # destinatario de los mensajes
CONTACT_FROM_EMAIL=onboarding@resend.dev      # remitente; en desarrollo, el de pruebas de Resend
```

Convenciones:

- El correo se envía con asunto `[Arcade Vault] Mensaje de <NOMBRE>`, cuerpo de texto plano con nombre, correo y mensaje, y `replyTo` igual al correo del visitante.
- Todos los textos de la página salen literalmente de `about.jsx`.
- `validateContact` se usa en cliente y en servidor; es la única definición de las reglas.
- Los valores del formulario se recortan (`trim`) antes de validar y enviar.
- La Server Action nunca devuelve ni registra la API key ni el error crudo de Resend; los detalles solo van a `console.error` del servidor.
- Nueva ruta: `/about`.

---

## Plan de implementación

Cada paso deja la app compilando y ejecutable. Antes de escribir código, leer en `node_modules/next/dist/docs/` las guías de Server Actions (`app/guides/server-actions.md`), formularios (`app/guides/forms.md`), variables de entorno (`app/guides/environment-variables.md`) y Cache Components, y usar `/frontend-design` para la UI.

1. Instalar `resend` (`npm install resend`) y crear `.env.example` con las tres variables vacías. Comprobar que `.env*.local` está ignorado por git. Verificar: `npm run build` pasa.
2. Portar a `app/globals.css` el bloque `ABOUT PAGE` de la plantilla. Verificar: `npm run build` pasa y ninguna otra pantalla cambia de aspecto.
3. Crear `lib/contact.ts` con `CONTACT_LIMITS`, los tipos y `validateContact`. Verificar: `npm run build` pasa.
4. Crear `app/about/actions.ts` con `sendContactMessage`: revalida con `validateContact`, comprueba las tres variables (`NOT_CONFIGURED`), envía con Resend y mapea cualquier fallo a `SEND_FAILED`. Verificar: `npm run build` pasa.
5. Crear `components/about/highlight-icon.tsx` (servidor) con los tres SVG `HEART`, `BROWSER` y `PLANT`.
6. Crear `components/about/contact-form.tsx` (cliente): estado de campos, validación con `validateContact`, `shake`, estado de envío, llamada a `sendContactMessage`, mensaje de error y terminal de éxito con «ENVIAR OTRO MENSAJE».
7. Crear `app/about/page.tsx` (servidor) con hero, destacados, divisor y sección de contacto, usando `Reveal` y `ContactForm`, más sus metadatos. Verificar: `/about` se ve completa y el formulario envía un correo de prueba.
8. Actualizar `components/nav.tsx`: «Acerca de» como `Link` a `/about` en desktop y panel móvil, y `sectionOf` lo marca activo en `/about`. Verificar: el estado activo de las demás rutas no cambia.
9. Pulir: revisión responsive a 375 px y 900 px, `prefers-reduced-motion` y `npm run lint` limpio.

---

## Criterios de aceptación

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `/about` carga sin errores ni avisos de hidratación en la consola.
- [ ] `/about` muestra, en orden: hero con título «ACERCA DE ARCADE VAULT», la misión, 3 destacados, banner divisor con 24 píxeles y la sección «CONTÁCTANOS».
- [ ] La sección de contacto muestra los tres consejos «RESPUESTA EN 24-48H», «SUGERENCIAS BIENVENIDAS» y «SIN SPAM, JAMÁS».
- [ ] Enviar el formulario con algún campo vacío no llama a la Server Action y aplica la animación `shake`.
- [ ] Un correo sin formato válido se rechaza en cliente y también en servidor (`INVALID_INPUT`).
- [ ] Con las variables de entorno configuradas, enviar un mensaje válido entrega un correo en `CONTACT_TO_EMAIL` con asunto `[Arcade Vault] Mensaje de <NOMBRE>` y con `Reply-To` igual al correo del visitante.
- [ ] Tras un envío correcto aparece el terminal «VAULT-OS // TERMINAL» con «MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, <NOMBRE EN MAYÚSCULAS>.».
- [ ] «ENVIAR OTRO MENSAJE» vuelve al formulario con los tres campos vacíos.
- [ ] Mientras la acción está pendiente, el botón queda deshabilitado y no se puede enviar dos veces.
- [ ] Con una `RESEND_API_KEY` inválida o sin configurar, el formulario muestra un mensaje de error, conserva lo escrito y no muestra el terminal de éxito.
- [ ] Ni la respuesta de la acción ni el HTML o los bundles de cliente contienen el valor de `RESEND_API_KEY`.
- [ ] El Nav muestra «Acerca de» como enlace a `/about` en desktop y en el panel móvil; queda activo en `/about` y no lo está en el resto de rutas.
- [ ] «Inicio», «Biblioteca» y «Salón de la Fama» conservan su estado activo del SPEC 02.
- [ ] Las secciones con `.reveal` se hacen visibles al entrar en pantalla; con `prefers-reduced-motion: reduce` aparecen sin animación.
- [ ] A 375 px de ancho `/about` no tiene scroll horizontal.
- [ ] `.env.example` existe, lista las tres variables sin valores reales, y ningún archivo `.env*.local` queda versionado.

---

## Decisiones tomadas y descartadas

- **Sí:** Resend como proveedor de correo. Decisión del usuario.
- **Sí:** Server Action para el envío. Sin endpoint público que mantener, validación en servidor y encaja con el App Router.
- **No:** Route Handler `POST /api/contact`. Más código y sin otro consumidor que lo justifique.
- **Sí:** ruta `/about` y activar «Acerca de» en el Nav. Desbloquea el elemento que el SPEC 02 dejó deshabilitado.
- **No:** ruta `/acerca-de`. Se prefiere el nombre de la plantilla; las rutas en español del SPEC 01 no se extienden a esta.
- **Sí:** destinatario y remitente por variables de entorno. Ningún correo ni clave se versiona y el remitente cambia a un dominio verificado sin tocar código.
- **No:** correos hardcodeados en el código.
- **Sí:** solo la validación de la plantilla (campos obligatorios y `shake`), reforzada en servidor con formato de correo y límites de longitud. Decisión del usuario; lo mínimo para no enviar basura ni abusar del tamaño del cuerpo.
- **No:** honeypot, CAPTCHA o rate limiting. Decisión del usuario; si el spam aparece, va en otro spec.
- **Sí:** mostrar el terminal de éxito solo con confirmación de Resend. La plantilla lo mostraba siempre, pero con envío real sería mentira ante un fallo.
- **Sí:** en error se muestra un mensaje en el formulario y se conservan los datos. El visitante puede reintentar sin reescribir.
- **Sí:** `replyTo` igual al correo del visitante, con `from` fijo. Permite responder desde la bandeja sin suplantar remitentes.
- **Sí:** correo en texto plano. Suficiente para un buzón interno y evita añadir dependencias.
- **No:** React Email. Sobredimensionado para este caso.
- **Sí:** reutilizar `Reveal` del SPEC 02. Evita repetir el `IntersectionObserver` de la plantilla.
- **Sí:** estilos portados a `app/globals.css`, como en los SPEC 01 y 02, sin reescribirlos en utilidades de Tailwind.
- **Sí:** la página es un componente de servidor; solo `ContactForm` y `Reveal` son de cliente.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Con el remitente de pruebas `onboarding@resend.dev`, Resend solo entrega al correo de la cuenta del propietario. | Usar como `CONTACT_TO_EMAIL` el correo registrado en Resend durante desarrollo; documentarlo en `.env.example`. |
| La API key se filtra al cliente o al repositorio. | Variable sin prefijo `NEXT_PUBLIC_`, lectura solo en `app/about/actions.ts`, `.env*.local` ignorado y criterio de aceptación específico. |
| Las Server Actions son endpoints públicos: cualquiera puede llamarlas sin pasar por la UI. | Revalidar siempre en servidor con `validateContact`; el riesgo de spam queda aceptado y registrado como fuera de alcance. |
| `cacheComponents: true` y acceso a `process.env` o datos dinámicos durante el render. | Las variables solo se leen dentro de la acción, nunca en el render de la página; leer la guía de Cache Components antes del paso 7. |
| Los bloques CSS de `ABOUT PAGE` chocan con clases existentes (`.field`, `.btn`, `.kicker`, `.shake`). | Comparar selectores antes de pegar, renombrar solo si hay colisión real y comprobar que `/login` (que usa `.field`) no cambia. |
| El error del servicio (cuota, clave inválida) queda sin diagnosticar porque la UI solo muestra un mensaje genérico. | La acción registra el detalle con `console.error` en el servidor sin exponerlo al cliente. |

---

## Qué **no** está en este spec

- Honeypot, CAPTCHA o rate limiting.
- Dominio propio verificado en Resend.
- Correo de confirmación al visitante o respuesta automática.
- Persistencia de mensajes o panel para leerlos.
- Plantillas HTML de correo.
- Cambios en el resto de pantallas, tests automatizados e internacionalización.

Cada uno de estos puntos, si se aborda, tendrá su propio spec.
