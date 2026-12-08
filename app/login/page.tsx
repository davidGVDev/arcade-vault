import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = {
  title: "Acceso · Arcade Vault",
  description: "Inicia sesión o crea tu cuenta en Arcade Vault.",
};

export default function LoginPage() {
  return <AuthForm />;
}
