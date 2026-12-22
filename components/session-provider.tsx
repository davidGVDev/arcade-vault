"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { createClient } from "@/lib/supabase/client";

export interface SessionUser {
  id: string;
  /** `profiles.username`: mayúsculas, máx. 10 caracteres */
  name: string;
}

interface SessionContextValue {
  user: SessionUser | null;
  /** `true` hasta conocer la sesión. */
  loading: boolean;
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let supabase: ReturnType<typeof createClient>;
    try {
      supabase = createClient();
    } catch {
      // Sin variables de Supabase no hay sesión posible.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }

    let active = true;
    // Solo se aplica la lectura del último cambio de sesión.
    let latest = 0;
    let loadedId: string | null = null;

    const apply = async (userId: string | null) => {
      const current = ++latest;
      let next: SessionUser | null = null;
      if (userId) {
        const { data } = await supabase
          .from("profiles")
          .select("username")
          .eq("id", userId)
          .maybeSingle();
        if (data) next = { id: userId, name: data.username };
      }
      if (!active || current !== latest) return;
      loadedId = next?.id ?? null;
      setUser(next);
      setLoading(false);
    };

    // Emite la sesión guardada al suscribirse y después cada cambio.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const userId = session?.user.id ?? null;
      // Renovar el token no cambia el perfil.
      if (userId && userId === loadedId) return;
      // Llamar a Supabase dentro de este callback puede bloquear el cliente.
      setTimeout(() => void apply(userId), 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      // Solo este navegador: las sesiones de otros dispositivos siguen.
      await createClient().auth.signOut({ scope: "local" });
    } catch {
      // Sin Supabase no hay sesión que cerrar.
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, logout }),
    [user, loading, logout],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error("useSession debe usarse dentro de <SessionProvider>");
  }
  return ctx;
}
