# Arcade Vault

Plataforma para jugar online y competir por la mayor cantidad de puntos, con estética arcade retro.

## Estado del proyecto

| Funcionalidad | Estado |
| --- | --- |
| Landing, biblioteca, detalle, reproductor, acceso y Salón de la Fama | Implementado, con datos mock |
| Asteroids | Jugable (requiere teclado) |
| Resto de juegos del catálogo | Simulación en el reproductor |
| Formulario de contacto (`/about`) | Envía correos reales con Resend |
| Supabase | Clientes configurados; sin tablas ni autenticación |
| Puntuaciones y ranking reales | Pendiente |

## Tecnologías

- Next.js 16 (App Router, Cache Components) y React 19
- TypeScript
- Tailwind CSS 4
- Supabase
- Resend

## Puesta en marcha

Requiere Node.js 20.9 o superior.

```bash
npm install
cp .env.example .env.local
npm run dev
```

La aplicación queda disponible en <http://localhost:3000>.

### Variables de entorno

| Variable | Uso |
| --- | --- |
| `RESEND_API_KEY` | Clave de API de Resend |
| `CONTACT_TO_EMAIL` | Destinatario de los mensajes de contacto |
| `CONTACT_FROM_EMAIL` | Remitente; en desarrollo, `onboarding@resend.dev` |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto de Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave publicable de Supabase |

Sin las variables de Resend, la aplicación funciona, pero el formulario de contacto muestra un error. Con el remitente de pruebas, Resend solo entrega al correo de tu propia cuenta.

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run start` | Servidor de producción |
| `npm run lint` | Análisis con ESLint |

## Controles de Asteroids

| Tecla | Acción |
| --- | --- |
| `←` `→` | Girar |
| `↑` | Impulsar |
| `Espacio` | Disparar |
| `P` | Pausar o reanudar |

## Estructura

```
app/          Rutas (App Router)
components/   Componentes de React
lib/          Catálogo, datos mock, motores de juego y clientes de Supabase
specs/        Especificaciones de cada funcionalidad
references/   Plantillas visuales y juegos originales en JavaScript
```

## Spec Driven Design

El proyecto se desarrolla a partir de especificaciones:

1. `/spec` redacta la especificación de una funcionalidad en `specs/`.
2. Se revisa y se aprueba.
3. `/spec-impl NN-slug` crea la rama e implementa el spec paso a paso.

| Spec | Contenido |
| --- | --- |
| [01](specs/01-mvp-pantallas-visuales.md) | Pantallas visuales del MVP |
| [02](specs/02-home-landing.md) | Landing page |
| [03](specs/03-about-contacto-resend.md) | Acerca de y contacto con Resend |
| [04](specs/04-integracion-supabase.md) | Integración base de Supabase |
| [05](specs/05-juego-asteroids.md) | Juego Asteroids |

## Skills usadas

Las skills ya están incluidas en el repositorio (`.claude/skills/`). Para instalarlas en otro proyecto:

```bash
npx skills@latest add Klerith/fernando-skills   # spec y spec-impl
npx skills@latest add anthropics/skills         # frontend-design
```

Más información en [Klerith/fernando-skills](https://github.com/Klerith/fernando-skills).
