"use server";

import { Resend } from "resend";
import {
  validateContact,
  type ContactInput,
  type ContactResult,
} from "@/lib/contact";

export async function sendContactMessage(
  input: ContactInput,
): Promise<ContactResult> {
  // Las Server Actions son endpoints públicos: se revalida siempre en servidor.
  const data = {
    name: String(input?.name ?? "").trim(),
    email: String(input?.email ?? "").trim(),
    message: String(input?.message ?? "").trim(),
  };

  if (validateContact(data)) {
    return { ok: false, error: "INVALID_INPUT" };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;

  if (!apiKey || !to || !from) {
    console.error("[contact] Faltan variables de entorno de Resend.");
    return { ok: false, error: "NOT_CONFIGURED" };
  }

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: data.email,
      subject: `[Arcade Vault] Mensaje de ${data.name}`,
      text: `Nombre: ${data.name}\nCorreo: ${data.email}\n\nMensaje:\n${data.message}\n`,
    });

    if (error) {
      console.error("[contact] Resend devolvió un error:", error);
      return { ok: false, error: "SEND_FAILED" };
    }

    return { ok: true, name: data.name };
  } catch (err) {
    console.error("[contact] Fallo al enviar con Resend:", err);
    return { ok: false, error: "SEND_FAILED" };
  }
}
