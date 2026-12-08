export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary text-lg font-bold text-white shadow-sm">
            G
          </span>
          <div>
            <p className="text-lg font-bold tracking-tight text-brand-dark">
              GrowMark
            </p>
            <p className="text-xs text-slate-600">
              Para negocios y emprendimientos en Perú
            </p>
          </div>
        </div>
        <span className="rounded-full bg-brand-sage px-3 py-1 text-xs font-semibold text-brand-dark">
          MVP en preparación
        </span>
      </header>

      <section className="my-10 space-y-6">
        <div className="max-w-2xl space-y-4">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-brand-dark sm:text-4xl">
            Vende más en redes sin complicarte la vida
          </h1>
          <p className="text-base leading-relaxed text-slate-700">
            GrowMark te ayuda a escribir mensajes atractivos para tus productos,
            crear tu enlace directo de WhatsApp, definir tu zona de entrega y
            ver en Soles (S/) si tus promociones están dando ganancias.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <article className="rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-primary">
              Fase 1
            </p>
            <h2 className="mt-1 text-base font-bold text-brand-dark">
              Tu cuenta y tu marca
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Guarda tu logo, colores, rubro y número de WhatsApp una sola vez.
            </p>
          </article>

          <article className="rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-primary">
              Fase 2
            </p>
            <h2 className="mt-1 text-base font-bold text-brand-dark">
              Textos listos con IA
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Recibe 3 propuestas para copiar y pegar, más un calendario mensual.
            </p>
          </article>

          <article className="rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-primary">
              Fase 3
            </p>
            <h2 className="mt-1 text-base font-bold text-brand-dark">
              WhatsApp y zona local
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Genera tu enlace wa.me y marca tu radio de entrega entre 5 y 25 km.
            </p>
          </article>

          <article className="rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-primary">
              Fase 4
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
