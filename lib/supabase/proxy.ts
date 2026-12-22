import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import type { Database } from "./database.types";
import { getSupabaseEnv } from "./env";

// Refresca la sesión antes de renderizar: los Server Components no pueden
// escribir cookies. No protege rutas, ninguna pantalla exige sesión.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  try {
    const { url, publishableKey } = getSupabaseEnv();

    const supabase = createServerClient<Database>(url, publishableKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          // En la petición, para que el renderizado vea el token nuevo; en la
          // respuesta, para que lo guarde el navegador.
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          // Cabeceras que impiden cachear una respuesta con la sesión.
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    });

    // Valida el token y lo renueva si ha caducado. No metas código entre la
    // creación del cliente y esta llamada.
    await supabase.auth.getClaims();
  } catch {
    // Sin variables o sin Supabase la petición sigue: cada pantalla muestra
    // su propio error.
  }

  return response;
}
