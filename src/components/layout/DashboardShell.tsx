"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ClipboardCheck,
  Loader2,
  LogOut,
  MapPin,
  Sparkles,
  Store,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: typeof Store;
  available: boolean;
  phaseLabel?: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/perfil",
    label: "Perfil de Marca",
    shortLabel: "Marca",
    icon: Store,
    available: true,
  },
  {
    href: "/diagnostico",
    label: "Diagnóstico",
    shortLabel: "Plan",
    icon: ClipboardCheck,
    available: true,
  },
  {
    href: "/contenido",
    label: "Textos y Calendario",
    shortLabel: "Textos",
    icon: Sparkles,
    available: true,
  },
  {
    href: "/alcance",
    label: "WhatsApp y Zona",
    shortLabel: "Alcance",
    icon: MapPin,
    available: false,
    phaseLabel: "Fase 3",
  },
  {
    href: "/metricas",
    label: "Mis Ganancias",
    shortLabel: "Ganancias",
    icon: BarChart3,
    available: false,
    phaseLabel: "Fase 4",
  },
];

interface DashboardShellProps {
  userEmail: string;
  children: React.ReactNode;
}

export function DashboardShell({ userEmail, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-dvh bg-brand-cream md:flex">
      {/* Barra lateral escritorio */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:justify-between md:border-r md:border-emerald-900/10 md:bg-white md:p-5">
        <div className="space-y-6">
          <Link href="/perfil" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-lg font-bold text-white shadow-xs">
              G
            </span>
            <div className="min-w-0">
              <p className="text-base font-bold leading-tight text-brand-dark">
                GrowMark
              </p>
              <p className="truncate text-xs text-slate-500">Panel de negocio</p>
            </div>
          </Link>

          <nav aria-label="Menú principal" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);

              if (!item.available) {
                return (
                  <div
                    key={item.href}
                    aria-disabled="true"
                    className="flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-400"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.phaseLabel && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                        {item.phaseLabel}
                      </span>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-bold transition-colors ${
                    isActive
                      ? "bg-brand-primary text-white shadow-2xs"
                      : "text-brand-dark hover:bg-brand-sage/60"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-4">
          <div className="rounded-xl bg-brand-cream px-3 py-2">
            <p className="text-[11px] font-medium text-slate-500">Cuenta activa</p>
            <p className="truncate text-xs font-semibold text-brand-dark">
              {userEmail}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{signingOut ? "Saliendo..." : "Cerrar sesión"}</span>
          </button>
        </div>
      </aside>

      {/* Contenedor principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barra superior móvil */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-emerald-900/10 bg-white/95 px-4 py-3 backdrop-blur-xs md:hidden">
          <Link href="/perfil" className="flex min-w-0 items-center gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-base font-bold text-white">
              G
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight text-brand-dark">
                GrowMark
              </p>
              <p className="truncate text-[11px] text-slate-500">{userEmail}</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-label="Cerrar sesión"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Salir</span>
          </button>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 pb-24 sm:px-6 md:py-8 md:pb-10">
          {children}
        </main>
      </div>

      {/* Barra inferior móvil (360px+) */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-emerald-900/10 bg-white/95 px-1.5 py-1.5 backdrop-blur-xs md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5 gap-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);

            if (!item.available) {
              return (
                <li key={item.href}>
                  <span
                    aria-disabled="true"
                    className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[10px] font-medium text-slate-400"
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span className="max-w-full truncate">{item.shortLabel}</span>
                  </span>
                </li>
              );
            }

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[10px] font-bold transition-colors ${
                    isActive
                      ? "bg-brand-sage text-brand-dark"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-brand-primary" : "text-slate-500"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="max-w-full truncate">{item.shortLabel}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
