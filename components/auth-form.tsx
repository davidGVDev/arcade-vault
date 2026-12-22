"use client";

import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "@/components/session-provider";
import {
  authErrorMessage,
  normalizeUsername,
  OAUTH_FAILED,
  SERVICE_UNAVAILABLE,
  USERNAME_MAX,
  USERNAME_TAKEN,
  validateSignIn,
  validateSignUp,
} from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

type Tab = "in" | "up";

type Fields = { username: string; email: string; password: string };

const EMPTY: Fields = { username: "", email: "", password: "" };

// `null` si el usuario está libre; si no, el mensaje de error.
async function checkUsername(
  supabase: ReturnType<typeof createClient>,
  username: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();
  if (error) return SERVICE_UNAVAILABLE;
  return data ? USERNAME_TAKEN : null;
}

// Devuelven el mensaje de error, o `null` si la sesión queda iniciada.
async function signIn({ email, password }: Fields): Promise<string | null> {
  const { error } = await createClient().auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  return error ? authErrorMessage(error.code) : null;
}

async function signUp(fields: Fields): Promise<string | null> {
  const supabase = createClient();
  const username = normalizeUsername(fields.username);

  const taken = await checkUsername(supabase, username);
  if (taken) return taken;

  const { error } = await supabase.auth.signUp({
    email: fields.email.trim(),
    password: fields.password,
    options: { data: { username } },
  });
  if (!error) return null;

  // Si otra persona registra el usuario entre la comprobación y el alta, falla
  // la base de datos y Supabase devuelve un error genérico.
  if (error.code === "unexpected_failure") {
    return (await checkUsername(supabase, username)) ?? SERVICE_UNAVAILABLE;
  }
  return authErrorMessage(error.code);
}

function AuthCard({ children }: { children: ReactNode }) {
  return (
    <div className="av-auth-wrap fade-in">
      <div className="auth-card">
        <div className="auth-header">
          <div className="mark"></div>
          <h2 className="neon-cyan">ARCADE VAULT</h2>
          <div
            className="mono"
            style={{
              fontSize: 11,
              color: "var(--ink-faint)",
              letterSpacing: "0.16em",
              marginTop: 6,
            }}
          >
            ACCESO AL SISTEMA · v2.6
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

function AccountView({
  name,
  onLogout,
}: {
  name: string;
  onLogout: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);

  const close = async () => {
    setBusy(true);
    await onLogout();
    setBusy(false);
  };

  return (
    <div className="account">
      <p className="account-label">Has entrado como</p>
      <p className="account-name neon-yellow">{name}</p>
      <p className="account-note">
        Tus puntuaciones se guardan con este nombre.
      </p>
      <Link href="/games" className="btn lg">
        IR A LA BIBLIOTECA
      </Link>
      <button
        type="button"
        className="btn magenta"
        disabled={busy}
        onClick={close}
      >
        {busy ? "CERRANDO…" : "CERRAR SESIÓN"}
      </button>
    </div>
  );
}

type Provider = "google" | "github";

const PROVIDERS: { id: Provider; label: string; icon: string }[] = [
  { id: "google", label: "GOOGLE", icon: "◆" },
  { id: "github", label: "GITHUB", icon: "▣" },
];

// `failure` es el error al iniciar el acceso; el de la vuelta llega en la URL.
function ProviderError({ failure }: { failure: string | null }) {
  const params = useSearchParams();
  const message =
    failure ?? (params.get("error") === "oauth" ? OAUTH_FAILED : null);
  if (!message) return null;

  return (
    <p className="contact-error social-error" role="alert">
      {message}
    </p>
  );
}

export function AuthForm() {
  const router = useRouter();
  const { user, loading, logout } = useSession();
  const [tab, setTab] = useState<Tab>("in");
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Bloquea envíos repetidos antes de que React deshabilite el botón.
  const busyRef = useRef(false);
  const [providerError, setProviderError] = useState<string | null>(null);

  // Al volver atrás desde el proveedor, el navegador puede restaurar la página
  // tal como quedó, con los botones bloqueados.
  useEffect(() => {
    const restore = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      busyRef.current = false;
      setBusy(false);
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  const set = (key: keyof Fields, value: string) =>
    setFields((f) => ({ ...f, [key]: value }));

  const selectTab = (next: Tab) => {
    setTab(next);
    setError(null);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busyRef.current) return;

    const invalid =
      tab === "in" ? validateSignIn(fields) : validateSignUp(fields);
    if (invalid) {
      setError(invalid);
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setError(null);

    let failure: string | null;
    try {
      failure = await (tab === "in" ? signIn(fields) : signUp(fields));
    } catch {
      failure = SERVICE_UNAVAILABLE;
    }

    busyRef.current = false;
    setBusy(false);
    if (failure) {
      setError(failure);
      return;
    }
    // La ruta se oculta sin desmontarse: no debe conservar la contraseña.
    setFields(EMPTY);
    router.push("/");
  };

  // Sale de la app hacia el proveedor: si todo va bien, no hay nada que restaurar.
  const signInWith = async (provider: Provider) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setProviderError(null);

    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
    } catch {
      busyRef.current = false;
      setBusy(false);
      setProviderError(SERVICE_UNAVAILABLE);
    }
  };

  const playAsGuest = async () => {
    await logout();
    router.push("/");
  };

  if (loading) {
    return (
      <AuthCard>
        <p className="account account-label" role="status">
          Comprobando tu sesión…
        </p>
      </AuthCard>
    );
  }

  if (user) {
    return (
      <AuthCard>
        <AccountView name={user.name} onLogout={logout} />
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <div className="auth-tabs">
        <button
          type="button"
          className={tab === "in" ? "on" : ""}
          aria-pressed={tab === "in"}
          disabled={busy}
          onClick={() => selectTab("in")}
        >
          INICIAR SESIÓN
        </button>
        <button
          type="button"
          className={tab === "up" ? "on" : ""}
          aria-pressed={tab === "up"}
          disabled={busy}
          onClick={() => selectTab("up")}
        >
          CREAR CUENTA
        </button>
      </div>

      <form onSubmit={submit} noValidate>
        {tab === "up" && (
          <div className="field slide-in">
            <label htmlFor="auth-username">Usuario</label>
            <input
              id="auth-username"
              value={fields.username}
              onChange={(e) => set("username", e.target.value.toUpperCase())}
              placeholder="PX_KAI"
              maxLength={USERNAME_MAX}
              autoComplete="username"
              autoCapitalize="characters"
              spellCheck={false}
              aria-describedby="auth-username-hint"
            />
            <p className="hint" id="auth-username-hint">
              Así saldrás en los rankings. No se puede cambiar.
            </p>
          </div>
        )}
        <div className="field">
          <label htmlFor="auth-email">Correo electrónico</label>
          <input
            id="auth-email"
            type="email"
            value={fields.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder="jugador@vault.gg"
            autoComplete="email"
          />
        </div>
        <div className="field">
          <label htmlFor="auth-password">Contraseña</label>
          <input
            id="auth-password"
            type="password"
            value={fields.password}
            onChange={(e) => set("password", e.target.value)}
            placeholder="••••••••"
            autoComplete={tab === "in" ? "current-password" : "new-password"}
          />
        </div>

        {error && (
          <p className="contact-error" role="alert">
            {error}
          </p>
        )}

        <button
          className="btn lg"
          type="submit"
          disabled={busy}
          style={{ width: "100%", marginTop: 8 }}
        >
          {tab === "in"
            ? busy
              ? "ENTRANDO…"
              : "ENTRAR AL VAULT"
            : busy
              ? "CREANDO CUENTA…"
              : "CREAR Y JUGAR"}
        </button>
      </form>

      <button
        type="button"
        className="btn ghost"
        style={{ width: "100%", marginTop: 10 }}
        disabled={busy}
        onClick={playAsGuest}
      >
        JUGAR COMO INVITADO
      </button>

      <div className="auth-divider">O CONTINÚA CON</div>
      <div className="social">
        {PROVIDERS.map(({ id, label, icon }) => (
          <button
            key={id}
            className="btn ghost"
            type="button"
            disabled={busy}
            onClick={() => signInWith(id)}
          >
            {icon}&nbsp; {label}
          </button>
        ))}
      </div>
      <Suspense fallback={null}>
        <ProviderError failure={providerError} />
      </Suspense>

      <div
        style={{
          marginTop: 18,
          textAlign: "center",
          fontSize: 11,
          color: "var(--ink-faint)",
          letterSpacing: "0.1em",
        }}
      >
        AL ENTRAR ACEPTAS LOS TÉRMINOS DEL SALÓN ARCADE
      </div>
    </AuthCard>
  );
}
