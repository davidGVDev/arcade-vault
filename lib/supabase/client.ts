import { createBrowserClient } from "@supabase/ssr";

import { getSupabaseEnv } from "./env";

// Cliente para componentes de cliente.
export function createClient() {
  const { url, publishableKey } = getSupabaseEnv();

  return createBrowserClient(url, publishableKey);
}
