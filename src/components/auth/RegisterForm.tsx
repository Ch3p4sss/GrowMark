"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Loader2, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

function translateRegisterError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("user already registered")) {
    return "Este correo ya tiene una cuenta registrada. Prueba iniciando sesión.";
  }
  if (lower.includes("password should be at least")) {
    return "Tu contraseña debe tener al menos 6 caracteres.";
  }
  if (lower.includes("invalid email") || lower.includes("unable to validate email")) {
    return "Ingresa un correo electrónico válido.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Espera un momento antes de volver a intentar el registro.";
  }
  return "No pudimos crear tu cuenta en este momento. Intenta nuevamente.";
}

export function RegisterForm() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("Ingresa tu correo electrónico.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Tu contraseña debe tener al menos 6 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Las contraseñas no coinciden. Revísalas e intenta de nuevo.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const emailRedirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/auth/callback?next=/perfil`
          : undefined;

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo,
        },
      });

      if (error) {
        setErrorMessage(translateRegisterError(error.message));
        return;
      }

      if (data.session) {
        router.push("/perfil");
        router.refresh();
        return;
      }

      setNeedsEmailConfirmation(true);
    } catch {
      setErrorMessage(
        "Ocurrió un problema de conexión. Verifica tu internet e intenta de nuevo."
      );
    } finally {
      setLoading(false);
    }
  }

  if (needsEmailConfirmation) {
    return (
      <div className="rounded-3xl border border-emerald-900/10 bg-white p-6 text-center shadow-sm sm:p-7">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-sage text-brand-primary">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-brand-dark">
          ¡Revisa tu correo para activar tu cuenta!
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Te enviamos un enlace de confirmación a{" "}
          <span className="font-semibold text-brand-dark">{email.trim()}</span>.
          Ábrelo para ingresar y configurar el perfil de tu negocio.
        </p>
        <Link
          href="/login"
          className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand-primary px-4 text-base font-bold text-white transition-colors hover:bg-brand-dark"
        >
          Ir a iniciar sesión
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:p-7">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-extrabold tracking-tight text-brand-dark">
          Crea tu cuenta en GrowMark
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          Empieza en menos de un minuto. Luego guardarás los datos de tu negocio
          una sola vez.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        <div className="space-y-1.5">
          <label
            htmlFor="register-email"
            className="block text-sm font-semibold text-brand-dark"
          >
            Correo electrónico
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tunegocio@correo.com"
            className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="register-password"
            className="block text-sm font-semibold text-brand-dark"
          >
            Contraseña
          </label>
          <div className="relative">
            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-white pl-3.5 pr-12 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
              }
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-dark"
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Eye className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="register-confirm-password"
            className="block text-sm font-semibold text-brand-dark"
          >
            Repite tu contraseña
          </label>
          <input
            id="register-confirm-password"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Vuelve a escribirla"
            className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-base font-bold text-white shadow-xs transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-65"
        >
          {loading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              <span>Creando cuenta...</span>
            </>
          ) : (
            <>
              <UserPlus className="h-5 w-5" aria-hidden="true" />
              <span>Crear mi cuenta</span>
            </>
          )}
        </button>
      </form>

      <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
        ¿Ya tienes una cuenta?{" "}
        <Link
          href="/login"
          className="font-bold text-brand-primary underline-offset-2 hover:underline"
        >
          Inicia sesión aquí
        </Link>
      </div>
    </div>
  );
}
