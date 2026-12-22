// Validación y mensajes de las cuentas. Sin dependencias de servidor.
// La base de datos impone las mismas reglas de usuario.

export const USERNAME_PATTERN = /^[A-Z0-9_]{3,10}$/;
export const USERNAME_MAX = 10;
export const PASSWORD_MIN = 8;

/** Nombre por defecto de los invitados: ninguna cuenta puede usarlo. */
const RESERVED_USERNAME = "INVITADO";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PASSWORD_TOO_SHORT = `LA CONTRASEÑA NECESITA ${PASSWORD_MIN} CARACTERES COMO MÍNIMO`;
const INVALID_EMAIL = "ESCRIBE UN CORREO VÁLIDO";

export const USERNAME_TAKEN = "ESE USUARIO YA EXISTE";
export const OAUTH_FAILED = "NO SE PUDO ENTRAR. INTÉNTALO DE NUEVO";
export const SERVICE_UNAVAILABLE =
  "SERVICIO NO DISPONIBLE. INTÉNTALO MÁS TARDE";

export function normalizeUsername(raw: string): string {
  return raw.trim().toUpperCase();
}

/** Devuelve el mensaje de error, o `null` si es válido. */
export function validateSignUp({
  username,
  email,
  password,
}: {
  username: string;
  email: string;
  password: string;
}): string | null {
  const name = normalizeUsername(username);
  if (!USERNAME_PATTERN.test(name)) {
    return `EL USUARIO ADMITE DE 3 A ${USERNAME_MAX} LETRAS SIN TILDE, NÚMEROS O _`;
  }
  if (name === RESERVED_USERNAME) return USERNAME_TAKEN;
  if (!EMAIL_PATTERN.test(email.trim())) return INVALID_EMAIL;
  if (Array.from(password).length < PASSWORD_MIN) return PASSWORD_TOO_SHORT;
  return null;
}

/** Devuelve el mensaje de error, o `null` si es válido. */
export function validateSignIn({
  email,
  password,
}: {
  email: string;
  password: string;
}): string | null {
  if (!EMAIL_PATTERN.test(email.trim())) return INVALID_EMAIL;
  // Al entrar no se exige longitud: decide Supabase.
  if (!password) return "ESCRIBE TU CONTRASEÑA";
  return null;
}

/** Mensaje para el `code` de un error de Supabase Auth. */
export function authErrorMessage(code: string | undefined): string {
  switch (code) {
    case "invalid_credentials":
      return "CORREO O CONTRASEÑA INCORRECTOS";
    case "user_already_exists":
    case "email_exists":
      return "YA HAY UNA CUENTA CON ESE CORREO";
    case "weak_password":
      return PASSWORD_TOO_SHORT;
    case "email_address_invalid":
    case "validation_failed":
      return INVALID_EMAIL;
    default:
      return SERVICE_UNAVAILABLE;
  }
}
