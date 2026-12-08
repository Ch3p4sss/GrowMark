import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Iniciar sesión — GrowMark",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-3xl border border-emerald-900/10 bg-white p-6 text-center text-sm text-slate-500">
          Cargando acceso...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
