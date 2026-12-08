"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Sparkles,
  Store,
} from "lucide-react";
import type { BrandProfile, BusinessDiagnostic } from "@/types/database";
import { formatPen } from "@/lib/utils/peru";

const GOAL_OPTIONS = [
  "Conseguir más pedidos por WhatsApp",
  "Vender más de un producto o promoción",
  "Hacer conocido mi negocio en mi zona",
  "Que mis clientes vuelvan a comprarme",
] as const;

interface DiagnosticViewProps {
  brand: BrandProfile | null;
  initialDiagnostics: BusinessDiagnostic[];
}

function formatDateEsPe(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat("es-PE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(isoDate));
  } catch {
    return isoDate.slice(0, 10);
  }
}

export function DiagnosticView({
  brand,
  initialDiagnostics,
}: DiagnosticViewProps) {
  const latest = initialDiagnostics[0] ?? null;

  const [diagnostics, setDiagnostics] =
    useState<BusinessDiagnostic[]>(initialDiagnostics);
  const [budgetInput, setBudgetInput] = useState(
    latest ? String(latest.monthly_budget_pen) : "150"
  );
  const [mainGoal, setMainGoal] = useState(
    latest?.main_goal ?? GOAL_OPTIONS[0]
  );
  const [targetAudience, setTargetAudience] = useState(
    latest?.target_audience ?? ""
  );

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!brand) {
    return (
      <div className="rounded-3xl border border-emerald-900/10 bg-white p-6 text-center shadow-sm sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-sage text-brand-primary">
          <Store className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-brand-dark">
          Primero completa tu Perfil de Marca
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          Para darte recomendaciones adaptadas a tu rubro y negocio, guarda
          primero el nombre, rubro y WhatsApp de tu marca.
        </p>
        <Link
          href="/perfil"
          className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-base font-bold text-white transition-colors hover:bg-brand-dark"
        >
          <span>Ir a Perfil de Marca</span>
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsedBudget = Number(budgetInput.replace(",", "."));
    if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
      setErrorMessage(
        "Ingresa un presupuesto mensual válido en Soles (puede ser 0 si no piensas pagar anuncios)."
      );
      return;
    }

    if (targetAudience.trim().length < 3) {
      setErrorMessage(
        "Cuéntanos brevemente a quién le vendes (por ejemplo: familias y vecinos de mi distrito)."
      );
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/ai/diagnostic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monthly_budget_pen: parsedBudget,
          main_goal: mainGoal,
          target_audience: targetAudience.trim(),
        }),
      });

      const data = (await response.json()) as {
        diagnostic?: BusinessDiagnostic;
        error?: string;
      };

      if (!response.ok || !data.diagnostic) {
        setErrorMessage(
          data.error ?? "No pudimos generar tu diagnóstico. Intenta de nuevo."
        );
        return;
      }

      setDiagnostics((prev) => [data.diagnostic!, ...prev]);
      setSuccessMessage(
        "¡Listo! Guardamos tu diagnóstico y ya personalizamos tus próximas ideas de texto."
      );
    } catch {
      setErrorMessage(
        "Ocurrió un problema de conexión. Revisa tu internet e intenta nuevamente."
      );
    } finally {
      setLoading(false);
    }
  }

  const activeDiagnostic = diagnostics[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-sage px-3 py-1 text-xs font-semibold text-brand-dark">
          <ClipboardCheck
            className="h-3.5 w-3.5 text-brand-primary"
            aria-hidden="true"
          />
          <span>Para {brand.business_name}</span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-brand-dark sm:text-3xl">
          Diagnóstico rápido de tu negocio
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          Responde 3 preguntas simples y recibe un plan práctico en lenguaje
          claro, con la frecuencia ideal de publicaciones para tu rubro (
          <strong>{brand.industry}</strong>).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Formulario */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:p-6 lg:col-span-6"
        >
          {errorMessage && (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                aria-hidden="true"
              />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Presupuesto mensual */}
          <div className="space-y-1.5">
            <label
              htmlFor="monthly-budget"
              className="block text-sm font-semibold text-brand-dark"
            >
              1. ¿Cuánto puedes destinar al mes en promociones? (S/)
            </label>
            <div className="flex items-stretch">
              <span className="inline-flex min-h-12 items-center rounded-l-xl border border-r-0 border-slate-300 bg-slate-50 px-3.5 text-base font-bold text-brand-dark">
                S/
              </span>
              <input
                id="monthly-budget"
                name="monthly_budget_pen"
                type="number"
                min="0"
                step="10"
                inputMode="decimal"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                placeholder="150.00"
                className="min-h-12 min-w-0 flex-1 rounded-r-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>
            <p className="text-xs text-slate-500">
              Si por ahora solo quieres publicar gratis en tus redes y WhatsApp,
              escribe 0.
            </p>
          </div>

          {/* Objetivo principal */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-brand-dark">
              2. ¿Qué quieres lograr primero?
            </span>
            <div className="grid grid-cols-1 gap-2">
              {GOAL_OPTIONS.map((option) => {
                const selected = mainGoal === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setMainGoal(option)}
                    className={`flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-colors ${
                      selected
                        ? "border-brand-primary bg-brand-sage/60 text-brand-dark"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <span>{option}</span>
                    {selected && (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-brand-primary"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Público objetivo */}
          <div className="space-y-1.5">
            <label
              htmlFor="target-audience"
              className="block text-sm font-semibold text-brand-dark"
            >
              3. ¿Quiénes son tus clientes principales?
            </label>
            <textarea
              id="target-audience"
              name="target_audience"
              rows={3}
              maxLength={280}
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="Ej. Vecinos de Surco, oficinistas que buscan almuerzo rico y rápido, o mamás jóvenes..."
              className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-base font-bold text-white shadow-xs transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-65"
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Preparando tus recomendaciones...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" aria-hidden="true" />
                <span>Generar mi diagnóstico con IA</span>
              </>
            )}
          </button>
        </form>

        {/* Resultado del último diagnóstico */}
        <section className="space-y-4 lg:col-span-6">
          {activeDiagnostic ? (
            <div className="space-y-4 rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-brand-sage px-3 py-1 text-xs font-bold text-brand-dark">
                  Plan recomendado actual
                </span>
                <span className="text-xs text-slate-500">
                  {formatDateEsPe(activeDiagnostic.created_at)}
                </span>
              </div>

              <div className="rounded-2xl bg-brand-cream p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-brand-primary">
                  <CalendarClock className="h-4 w-4" aria-hidden="true" />
                  <span>Frecuencia semanal sugerida</span>
                </div>
                <p className="mt-1.5 text-base font-extrabold text-brand-dark">
                  {activeDiagnostic.posting_frequency}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Presupuesto considerado:{" "}
                  <strong>
                    {formatPen(Number(activeDiagnostic.monthly_budget_pen))}
                  </strong>
                </p>
              </div>

              <div className="space-y-2">
                <h2 className="text-sm font-bold text-brand-dark">
                  Recomendaciones prácticas para {brand.business_name}
                </h2>
                <div className="whitespace-pre-line rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-700">
                  {activeDiagnostic.ai_summary}
                </div>
              </div>

              <Link
                href="/contenido"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-accent px-5 text-base font-bold text-white shadow-xs transition-opacity hover:opacity-95"
              >
                <span>Crear mis textos listos para publicar</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-emerald-900/15 bg-white/70 p-6 text-center">
              <Sparkles
                className="mx-auto h-7 w-7 text-brand-primary"
                aria-hidden="true"
              />
              <h2 className="mt-3 text-base font-bold text-brand-dark">
                Aquí aparecerá tu plan personalizado
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Completa las 3 preguntas y en segundos te diremos cuántas veces
                publicar y qué destacar primero.
              </p>
            </div>
          )}

          {diagnostics.length > 1 && (
            <div className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-2xs">
              <h3 className="text-sm font-bold text-brand-dark">
                Diagnósticos anteriores ({diagnostics.length - 1})
              </h3>
              <ul className="mt-3 space-y-2.5">
                {diagnostics.slice(1, 5).map((item) => (
                  <li
                    key={item.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3 text-xs text-slate-600"
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold text-brand-dark">
                      <span className="truncate">{item.main_goal}</span>
                      <span className="shrink-0 text-slate-500">
                        {formatDateEsPe(item.created_at)}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">
                      {item.posting_frequency} ·{" "}
                      {formatPen(Number(item.monthly_budget_pen))}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
