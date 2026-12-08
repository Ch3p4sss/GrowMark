import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-dvh flex-col justify-between bg-brand-cream px-4 py-6 sm:px-6">
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-sage/60"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Inicio</span>
        </Link>

        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary text-base font-bold text-white shadow-xs">
            G
          </span>
          <span className="text-base font-bold tracking-tight text-brand-dark">
            GrowMark
          </span>
        </Link>
      </header>

      <main className="mx-auto my-6 w-full max-w-md">{children}</main>

      <footer className="mx-auto w-full max-w-md text-center text-xs text-slate-500">
        GrowMark · Hecho para negocios y emprendimientos en Perú
      </footer>
    </div>
  );
}
