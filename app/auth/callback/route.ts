import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

// Vuelta de Google o GitHub: canjea el `code` por la sesión (guardada en cookies).
export async function GET(request: NextRequest) {
  // Sin `code` es que se canceló o el proveedor falló.
  const code = request.nextUrl.searchParams.get("code");
  let signedIn = false;

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) throw error;
      signedIn = true;
    } catch (error) {
      console.error("No se pudo completar el acceso con el proveedor:", error);
    }
  }

  // Fuera del try: redirect() funciona lanzando una excepción.
  redirect(signedIn ? "/" : "/login?error=oauth");
}
