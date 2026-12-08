import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, LogIn } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      redirect("/perfil");
    }
  } catch {
    // Si aún no hay variables configuradas en algún entorno, muestra la portada pública.
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col justify-between px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-lg font-bold text-white shadow-xs">
            G
          </span>
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight tracking-tight text-brand-dark">
              GrowMark
            </p>
            <p className="truncate text-xs text-slate-600">
              Para negocios en Perú
            </p>
          </div>
        </div>
        <Link
          href="/login"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-brand-primary/20 bg-white px-3.5 text-sm font-bold text-brand-dark shadow-2xs transition-colors hover:bg-brand-sage/60"
        >
          <LogIn className="h-4 w-4 text-brand-primary" aria-hidden="true" />
          <span>Ingresar</span>
        </Link>
      </header>

      <section className="my-8 space-y-6 sm:my-10">
        <div className="max-w-2xl space-y-4">
          <span className="inline-flex items-center rounded-full bg-brand-sage px-3 py-1 text-xs font-semibold text-brand-dark">
            Pensado para emprender desde tu celular
          </span>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-brand-dark sm:text-4xl">
            Vende más en redes sin complicarte la vida
          </h1>
          <p className="text-base leading-relaxed text-slate-700">
            GrowMark te ayuda a ordenar tu marca, escribir textos atractivos
            para tus productos, compartir tu enlace de WhatsApp y ver en Soles
            (S/) si tus promociones están dando ganancias.
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Link
              href="/registro"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-base font-bold text-white shadow-xs transition-colors hover:bg-brand-dark"
            >
              <span>Crear mi cuenta gratis</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-emerald-900/15 bg-white px-5 text-base font-bold text-brand-dark transition-colors hover:bg-brand-sage/50"
            >
              <span>Ya tengo cuenta</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <article className="rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-2xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-primary">
              Disponible hoy
            </p>
            <h2 className="mt-1 text-base font-bold text-brand-dark">
              Tu cuenta y tu marca
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Guarda tu logo, colores, rubro y número de WhatsApp una sola vez.
            </p>
          </article>

          <article className="rounded-2xl border border-emerald-900/10 bg-white/80 p-4 shadow-2xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Próximamente · Fase 2
            </p>
            <h2 className="mt-1 text-base font-bold text-brand-dark">
              Textos listos con IA
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Recibe 3 propuestas para copiar y pegar, más un calendario mensual.
            </p>
          </article>

          <article className="rounded-2xl border border-emerald-900/10 bg-white/80 p-4 shadow-2xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Próximamente · Fase 3
            </p>
            <h2 className="mt-1 text-base font-bold text-brand-dark">
              WhatsApp y zona local
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Genera tu enlace wa.me y marca tu radio de entrega entre 5 y 25 km.
            </p>
          </article>

          <article className="rounded-2xl border border-emerald-900/10 bg-white/80 p-4 shadow-2xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Próximamente · Fase 4
            </p>
            <h2 className="mt-1 text-base font-bold text-brand-dark">
              Semáforo de ganancias
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Anota tu inversión y pedidos en S/ y descarga tu reporte en PDF.
            </p>
          </article>
        </div>
      </section>

      <footer className="border-t border-emerald-900/10 pt-4 text-xs text-slate-500">
        GrowMark MVP · Diseño mobile-first (360px+) · Moneda en Soles (S/)
      </footer>
    </main>
  );
}
