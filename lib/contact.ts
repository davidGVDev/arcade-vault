export const CONTACT_LIMITS = { name: 60, email: 120, message: 2000 } as const;

export interface ContactInput {
  name: string;
  email: string;
  message: string;
}

export type ContactError =
  /** Campos vacíos, correo inválido o longitud excedida */
  | "INVALID_INPUT"
  /** Faltan variables de entorno */
  | "NOT_CONFIGURED"
  /** Resend devolvió error o lanzó excepción */
  | "SEND_FAILED";

export type ContactResult =
  /** `name` ya normalizado (trim) */
  | { ok: true; name: string }
  | { ok: false; error: ContactError };

// Formato básico: algo@dominio.tld, sin espacios. Es lo mínimo para no enviar basura.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Única definición de las reglas del formulario; se usa en cliente y en servidor.
 * Recorta (`trim`) los valores antes de validar. Devuelve `null` si todo es válido.
 */
export function validateContact(input: ContactInput): ContactError | null {
  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();

  if (!name || !email || !message) return "INVALID_INPUT";
  if (
    name.length > CONTACT_LIMITS.name ||
    email.length > CONTACT_LIMITS.email ||
    message.length > CONTACT_LIMITS.message
  ) {
    return "INVALID_INPUT";
  }
  if (!EMAIL_RE.test(email)) return "INVALID_INPUT";

  return null;
}
