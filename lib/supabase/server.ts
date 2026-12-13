import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { Database } from "./database.types";
import { getSupabaseEnv } from "./env";

// Cliente para Server Components, Server Actions y Route Handlers.
// Crea una instancia por llamada: no la guardes en una variable global.
//
// Con `cacheComponents: true`, `cookies()` hace dinámico al componente que use
// este cliente: envuélvelo en <Suspense>.
export async function createClient() {
  const { url, publishableKey } = getSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Un Server Component no puede escribir cookies: se ignora.
        }
      },
    },
  });
}
