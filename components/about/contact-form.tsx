"use client";

import { useRef, useState, useTransition } from "react";
import { sendContactMessage } from "@/app/about/actions";
import {
  CONTACT_LIMITS,
  validateContact,
  type ContactError,
  type ContactInput,
} from "@/lib/contact";

const EMPTY: ContactInput = { name: "", email: "", message: "" };

const ERROR_TEXT: Record<ContactError, string> = {
  INVALID_INPUT:
    "REVISA LOS CAMPOS: TODOS SON OBLIGATORIOS Y EL CORREO DEBE SER VÁLIDO.",
  NOT_CONFIGURED:
    "EL ENVÍO DE MENSAJES NO ESTÁ DISPONIBLE AHORA. INTÉNTALO MÁS TARDE.",
  SEND_FAILED:
    "NO SE PUDO ENVIAR EL MENSAJE. TUS DATOS SIGUEN AQUÍ: INTÉNTALO DE NUEVO.",
};

export function ContactForm() {
  const [form, setForm] = useState<ContactInput>(EMPTY);
  const [sentName, setSentName] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [error, setError] = useState<ContactError | null>(null);
  const [pending, startTransition] = useTransition();
  // Bloqueo síncrono contra doble envío antes de que `pending` se refleje.
  const submitting = useRef(false);

  const update = (key: keyof ContactInput) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting.current) return;

    const data: ContactInput = {
      name: form.name.trim(),
      email: form.email.trim(),
      message: form.message.trim(),
    };

    if (validateContact(data)) {
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }

    submitting.current = true;
    setError(null);
    startTransition(async () => {
      try {
        const result = await sendContactMessage(data);
        if (result.ok) {
          setSentName(result.name);
        } else {
          setError(result.error);
        }
      } catch {
        setError("SEND_FAILED");
      } finally {
        submitting.current = false;
      }
    });
  };

  const reset = () => {
    setSentName(null);
    setError(null);
    setForm(EMPTY);
  };

  return (
    <form
      className={"contact-form" + (shake ? " shake" : "")}
      onSubmit={onSubmit}
      noValidate
    >
      {sentName === null ? (
        <>
          <div className="field">
            <label htmlFor="contact-name">NOMBRE</label>
            <input
              id="contact-name"
              name="name"
              autoComplete="name"
              maxLength={CONTACT_LIMITS.name}
              value={form.name}
              onChange={(e) => update("name")(e.target.value)}
              placeholder="px_kai"
            />
          </div>
          <div className="field">
            <label htmlFor="contact-email">CORREO ELECTRÓNICO</label>
            <input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={CONTACT_LIMITS.email}
              value={form.email}
              onChange={(e) => update("email")(e.target.value)}
              placeholder="jugador@vault.gg"
            />
          </div>
          <div className="field">
            <label htmlFor="contact-message">MENSAJE</label>
            <textarea
              id="contact-message"
              name="message"
              rows={5}
              maxLength={CONTACT_LIMITS.message}
              value={form.message}
              onChange={(e) => update("message")(e.target.value)}
              placeholder="Cuéntanos qué tienes en mente…"
            />
          </div>
          {error && (
            <p className="contact-error" role="alert">
              {ERROR_TEXT[error]}
            </p>
          )}
          <button
            className="btn xl press"
            type="submit"
            style={{ width: "100%" }}
            disabled={pending}
            aria-busy={pending}
          >
            {pending ? "ENVIANDO…" : "▶  ENVIAR MENSAJE"}
          </button>
        </>
      ) : (
        <div className="terminal-success">
          <div className="term-bar">
            <span className="dot r"></span>
            <span className="dot y"></span>
            <span className="dot g"></span>
            <span className="term-title">VAULT-OS // TERMINAL</span>
          </div>
          <div className="term-body" role="status">
            <div className="line">
              <span className="prompt">vault@arcade:~$</span> ./send_message
              --to=team
            </div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success">
              &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS,{" "}
              {sentName.toUpperCase()}.<span className="caret">_</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <button className="btn ghost" type="button" onClick={reset}>
                ENVIAR OTRO MENSAJE
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
