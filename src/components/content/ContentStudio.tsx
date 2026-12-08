"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileEdit,
  Loader2,
  Save,
  Sparkles,
  Store,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  AiCopyProposal,
  BrandProfile,
  BusinessDiagnostic,
  ContentItem,
  ContentStatus,
} from "@/types/database";
import { formatPen, MAX_COPY_LENGTH } from "@/lib/utils/peru";

const TONE_OPTIONS = [
  { value: "cercano", label: "Cercano y amigable" },
  { value: "oferta", label: "Oferta directa" },
  { value: "informativo", label: "Claro e informativo" },
  { value: "emotivo", label: "Cálido y emotivo" },
] as const;

const STATUS_META: Record<
  ContentStatus,
  { label: string; badgeClass: string }
> = {
  borrador: {
    label: "Borrador",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  listo: {
    label: "Listo",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  copiado: {
    label: "Copiado",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
};

const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const WEEKDAYS_SHORT = ["L", "M", "M", "J", "V", "S", "D"];

interface ContentStudioProps {
  brand: BrandProfile | null;
  latestDiagnostic: BusinessDiagnostic | null;
  initialItems: ContentItem[];
}

function buildCopyWithHashtags(copy: string, hashtags: string[]): string {
  const cleanCopy = copy.trim();
  const cleanTags = hashtags.filter(Boolean).join(" ").trim();
  if (!cleanTags) return cleanCopy;
  return `${cleanCopy}\n\n${cleanTags}`;
}

function formatScheduledDateLabel(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  try {
    return new Intl.DateTimeFormat("es-PE", {
      weekday: "short",
      day: "2-digit",
      month: "short",
    }).format(new Date(year, month, day));
  } catch {
    return dateStr;
  }
}

export function ContentStudio({
  brand,
  latestDiagnostic,
  initialItems,
}: ContentStudioProps) {
  const now = new Date();

  const [activeTab, setActiveTab] = useState<"generador" | "calendario">(
    "generador"
  );
  const [items, setItems] = useState<ContentItem[]>(initialItems);

  // Estado del formulario generador (US19)
  const [productOrPromo, setProductOrPromo] = useState("");
  const [priceInput, setPriceInput] = useState("");
  const [tone, setTone] = useState<string>("cercano");
  const [formScheduledDate, setFormScheduledDate] = useState("");
  const [generating, setGenerating] = useState(false);

  // Estado del editor del ítem activo
  const [activeItemId, setActiveItemId] = useState<string | null>(
    initialItems[0]?.id ?? null
  );
  const activeItem = useMemo(
    () => items.find((it) => it.id === activeItemId) ?? null,
    [items, activeItemId]
  );

  const [editorCopy, setEditorCopy] = useState(
    initialItems[0]?.selected_copy ?? ""
  );
  const [editorHashtags, setEditorHashtags] = useState<string[]>(
    initialItems[0]?.selected_hashtags ?? []
  );
  const [editorDate, setEditorDate] = useState(
    initialItems[0]?.scheduled_date ?? ""
  );
  const [editorStatus, setEditorStatus] = useState<ContentStatus>(
    initialItems[0]?.status ?? "borrador"
  );
  const [selectedProposalIndex, setSelectedProposalIndex] = useState(0);

  const [savingEdit, setSavingEdit] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Estado del calendario mensual
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth() + 1); // 1..12
  const [generatingCalendar, setGeneratingCalendar] = useState(false);
  const [updatingDateItemId, setUpdatingDateItemId] = useState<string | null>(
    null
  );

  function loadItemIntoEditor(item: ContentItem) {
    setActiveItemId(item.id);
    setEditorCopy(item.selected_copy ?? item.proposals?.[0]?.copy ?? "");
    setEditorHashtags(
      item.selected_hashtags?.length
        ? item.selected_hashtags
        : item.proposals?.[0]?.hashtags ?? []
    );
    setEditorDate(item.scheduled_date ?? "");
    setEditorStatus(item.status);
    setSelectedProposalIndex(0);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function handleGenerateCopy(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (productOrPromo.trim().length < 3) {
      setErrorMessage(
        "Escribe el producto o promoción que quieres anunciar (ej. Combo familiar de pollos a la brasa)."
      );
      return;
    }

    let parsedPrice: number | null = null;
    if (priceInput.trim() !== "") {
      const n = Number(priceInput.replace(",", "."));
      if (!Number.isFinite(n) || n < 0) {
        setErrorMessage("Ingresa un precio válido en Soles (S/).");
        return;
      }
      parsedPrice = n;
    }

    setGenerating(true);
    try {
      const response = await fetch("/api/ai/generate-copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_or_promo: productOrPromo.trim(),
          price_pen: parsedPrice,
          tone,
          scheduled_date: formScheduledDate || null,
        }),
      });

      const data = (await response.json()) as {
        item?: ContentItem;
        error?: string;
      };

      if (!response.ok || !data.item) {
        setErrorMessage(
          data.error ?? "No pudimos generar las propuestas. Intenta de nuevo."
        );
        return;
      }

      const newItem = data.item;
      setItems((prev) => [newItem, ...prev]);
      loadItemIntoEditor(newItem);
      setProductOrPromo("");
      setPriceInput("");
      setFormScheduledDate("");
      setSuccessMessage(
        "¡Listo! Generamos 3 propuestas para ti. Elige tu favorita y cópiala en un toque."
      );
    } catch {
      setErrorMessage(
        "Hubo un problema de conexión. Verifica tu internet e intenta nuevamente."
      );
    } finally {
      setGenerating(false);
    }
  }

  function handleSelectProposal(proposal: AiCopyProposal, index: number) {
    setSelectedProposalIndex(index);
    setEditorCopy(proposal.copy);
    setEditorHashtags(proposal.hashtags ?? []);
    setSuccessMessage(null);
  }

  async function persistItemUpdate(
    itemId: string,
    updates: Partial<
      Pick<
        ContentItem,
        "selected_copy" | "selected_hashtags" | "scheduled_date" | "status"
      >
    >
  ): Promise<ContentItem | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("content_items")
      .update(updates)
      .eq("id", itemId)
      .select()
      .single();

    if (error || !data) {
      setErrorMessage(
        `No pudimos guardar el cambio: ${error?.message ?? "Error desconocido"}`
      );
      return null;
    }

    const updated = data as ContentItem;
    setItems((prev) => prev.map((it) => (it.id === itemId ? updated : it)));
    return updated;
  }

  async function handleSaveEditor() {
    if (!activeItem) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    if (editorCopy.length > MAX_COPY_LENGTH) {
      setErrorMessage(
        `El texto supera el límite de ${MAX_COPY_LENGTH.toLocaleString("es-PE")} caracteres.`
      );
      return;
    }

    setSavingEdit(true);
    try {
      const updated = await persistItemUpdate(activeItem.id, {
        selected_copy: editorCopy.trim(),
        selected_hashtags: editorHashtags,
        scheduled_date: editorDate || null,
        status: editorStatus,
      });

      if (updated) {
        setSuccessMessage("¡Cambios guardados en tu biblioteca de textos!");
      }
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleCopyText(
    itemId: string,
    copyText: string,
    hashtags: string[]
  ) {
    setErrorMessage(null);
    const fullText = buildCopyWithHashtags(copyText, hashtags);

    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedId(itemId);
      setTimeout(() => {
        setCopiedId((current) => (current === itemId ? null : current));
      }, 2500);

      const updated = await persistItemUpdate(itemId, {
        selected_copy: copyText.trim(),
        selected_hashtags: hashtags,
        status: "copiado",
      });
      if (updated && activeItemId === itemId) {
        setEditorStatus("copiado");
      }
      setSuccessMessage(
        "¡Texto copiado! Ya puedes pegarlo en tu WhatsApp, Facebook o Instagram."
      );
    } catch {
      setErrorMessage(
        "Tu navegador no permitió copiar automáticamente. Selecciona el texto y cópialo manualmente."
      );
    }
  }

  async function handleQuickDateChange(itemId: string, newDate: string) {
    setUpdatingDateItemId(itemId);
    setErrorMessage(null);
    try {
      const updated = await persistItemUpdate(itemId, {
        scheduled_date: newDate || null,
      });
      if (updated && activeItemId === itemId) {
        setEditorDate(updated.scheduled_date ?? "");
      }
    } finally {
      setUpdatingDateItemId(null);
    }
  }

  async function handleGenerateCalendar() {
    setErrorMessage(null);
    setSuccessMessage(null);
    setGeneratingCalendar(true);
    try {
      const response = await fetch("/api/ai/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: calYear, month: calMonth }),
      });

      const data = (await response.json()) as {
        items?: ContentItem[];
        error?: string;
      };

      if (!response.ok || !data.items) {
        setErrorMessage(
          data.error ?? "No pudimos sugerir el calendario. Intenta de nuevo."
        );
        return;
      }

      setItems((prev) => [...data.items!, ...prev]);
      setSuccessMessage(
        `¡Listo! Agregamos ${data.items.length} ideas programadas para ${MONTH_NAMES[calMonth - 1]} ${calYear}.`
      );
    } catch {
      setErrorMessage(
        "Ocurrió un problema de conexión al generar el calendario."
      );
    } finally {
      setGeneratingCalendar(false);
    }
  }

  function shiftMonth(delta: number) {
    let nextMonth = calMonth + delta;
    let nextYear = calYear;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setCalMonth(nextMonth);
    setCalYear(nextYear);
  }

  const monthPrefix = `${calYear}-${String(calMonth).padStart(2, "0")}-`;

  const monthScheduledItems = useMemo(() => {
    return items
      .filter((it) => it.scheduled_date?.startsWith(monthPrefix))
      .sort((a, b) =>
        (a.scheduled_date ?? "").localeCompare(b.scheduled_date ?? "")
      );
  }, [items, monthPrefix]);

  const unscheduledItems = useMemo(
    () => items.filter((it) => !it.scheduled_date),
    [items]
  );

  const scheduledDaysSet = useMemo(() => {
    const days = new Set<number>();
    for (const item of monthScheduledItems) {
      const day = Number(item.scheduled_date?.slice(8, 10));
      if (day >= 1 && day <= 31) days.add(day);
    }
    return days;
  }, [monthScheduledItems]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(calYear, calMonth - 1, 1).getDay(); // 0=Dom..6=Sab
    const mondayOffset = (firstWeekday + 6) % 7; // 0=Lun..6=Dom
    const daysInMonth = new Date(calYear, calMonth, 0).getDate();

    const cells: Array<number | null> = [];
    for (let i = 0; i < mondayOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [calYear, calMonth]);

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
          Necesitamos el nombre y rubro de tu negocio para escribir propuestas
          listas para publicar con el estilo de tu marca.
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

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-sage px-3 py-1 text-xs font-semibold text-brand-dark">
            <Sparkles
              className="h-3.5 w-3.5 text-brand-primary"
              aria-hidden="true"
            />
            <span>{brand.business_name}</span>
          </span>
          {latestDiagnostic ? (
            <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-2xs">
              Frecuencia: {latestDiagnostic.posting_frequency}
            </span>
          ) : (
            <Link
              href="/diagnostico"
              className="rounded-full border border-brand-primary/30 bg-white px-3 py-1 text-xs font-semibold text-brand-primary hover:bg-brand-sage/40"
            >
              Hacer diagnóstico rápido →
            </Link>
          )}
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-brand-dark sm:text-3xl">
          Textos listos y Calendario
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          Crea 3 opciones de texto para tus productos, cópialas en un toque y
          organiza tus fechas del mes.
        </p>
      </div>

      {/* Pestañas táctiles */}
      <div
        role="tablist"
        aria-label="Secciones de contenido"
        className="grid grid-cols-2 gap-2 rounded-2xl border border-emerald-900/10 bg-white p-1.5 shadow-2xs"
      >
        <button
          role="tab"
          type="button"
          aria-selected={activeTab === "generador"}
          onClick={() => setActiveTab("generador")}
          className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition-colors ${
            activeTab === "generador"
              ? "bg-brand-primary text-white shadow-2xs"
              : "text-brand-dark hover:bg-brand-sage/50"
          }`}
        >
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Generar textos</span>
        </button>
        <button
          role="tab"
          type="button"
          aria-selected={activeTab === "calendario"}
          onClick={() => setActiveTab("calendario")}
          className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition-colors ${
            activeTab === "calendario"
              ? "bg-brand-primary text-white shadow-2xs"
              : "text-brand-dark hover:bg-brand-sage/50"
          }`}
        >
          <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Calendario ({monthScheduledItems.length})</span>
        </button>
      </div>

      {/* Alertas globales */}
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

      {/* PESTAÑA 1: GENERADOR DE COPYS (US19) */}
      {activeTab === "generador" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Formulario de entrada */}
            <form
              onSubmit={handleGenerateCopy}
              noValidate
              className="space-y-4 rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm lg:col-span-5"
            >
              <h2 className="text-base font-extrabold text-brand-dark">
                ¿Qué quieres anunciar hoy?
              </h2>

              <div className="space-y-1.5">
                <label
                  htmlFor="product-promo"
                  className="block text-sm font-semibold text-brand-dark"
                >
                  Producto o promoción
                </label>
                <textarea
                  id="product-promo"
                  rows={3}
                  maxLength={240}
                  value={productOrPromo}
                  onChange={(e) => setProductOrPromo(e.target.value)}
                  placeholder="Ej. 2x1 en empanadas recién horneadas hoy de 4 a 7 pm con delivery gratis en el distrito"
                  className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="price-pen"
                    className="block text-sm font-semibold text-brand-dark"
                  >
                    Precio en Soles{" "}
                    <span className="font-normal text-slate-500">
                      (opcional)
                    </span>
                  </label>
                  <div className="flex items-stretch">
                    <span className="inline-flex min-h-12 items-center rounded-l-xl border border-r-0 border-slate-300 bg-slate-50 px-3 text-sm font-bold text-brand-dark">
                      S/
                    </span>
                    <input
                      id="price-pen"
                      type="number"
                      min="0"
                      step="0.5"
                      inputMode="decimal"
                      value={priceInput}
                      onChange={(e) => setPriceInput(e.target.value)}
                      placeholder="25.00"
                      className="min-h-12 min-w-0 flex-1 rounded-r-xl border border-slate-300 bg-white px-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="form-date"
                    className="block text-sm font-semibold text-brand-dark"
                  >
                    Fecha{" "}
                    <span className="font-normal text-slate-500">
                      (opcional)
                    </span>
                  </label>
                  <input
                    id="form-date"
                    type="date"
                    value={formScheduledDate}
                    onChange={(e) => setFormScheduledDate(e.target.value)}
                    className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-sm font-semibold text-brand-dark">
                  Estilo del mensaje
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {TONE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTone(opt.value)}
                      className={`min-h-11 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors ${
                        tone === opt.value
                          ? "border-brand-primary bg-brand-sage/70 text-brand-dark"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={generating}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-base font-bold text-white shadow-xs transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-65"
              >
                {generating ? (
                  <>
                    <Loader2
                      className="h-5 w-5 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Escribiendo 3 propuestas...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                    <span>Generar 3 propuestas con IA</span>
                  </>
                )}
              </button>
            </form>

            {/* Editor de propuestas y copia en 1 toque */}
            <section className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm lg:col-span-7">
              {activeItem ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-extrabold text-brand-dark">
                        {activeItem.title}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {activeItem.price_pen !== null
                          ? `Precio: ${formatPen(Number(activeItem.price_pen))} · `
                          : ""}
                        Elige una opción, edítala si deseas y cópiala en 1 toque.
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold ${
                        STATUS_META[editorStatus].badgeClass
                      }`}
                    >
                      {STATUS_META[editorStatus].label}
                    </span>
                  </div>

                  {/* Selector de las 3 propuestas (US19) */}
                  {activeItem.proposals && activeItem.proposals.length > 1 && (
                    <div className="grid grid-cols-3 gap-2">
                      {activeItem.proposals.map((proposal, idx) => (
                        <button
                          key={proposal.id ?? idx}
                          type="button"
                          onClick={() => handleSelectProposal(proposal, idx)}
                          className={`min-h-11 rounded-xl border px-2 text-xs font-bold transition-colors ${
                            selectedProposalIndex === idx
                              ? "border-brand-primary bg-brand-primary text-white"
                              : "border-slate-200 bg-brand-cream/60 text-brand-dark hover:bg-brand-sage/60"
                          }`}
                        >
                          Opción {idx + 1}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Texto editable con límite estricto 2,200 */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label
                        htmlFor="editor-copy"
                        className="font-semibold text-brand-dark"
                      >
                        Texto listo para publicar
                      </label>
                      <span
                        className={`font-mono ${
                          editorCopy.length > MAX_COPY_LENGTH
                            ? "font-bold text-red-600"
                            : "text-slate-500"
                        }`}
                      >
                        {editorCopy.length.toLocaleString("es-PE")} /{" "}
                        {MAX_COPY_LENGTH.toLocaleString("es-PE")}
                      </span>
                    </div>
                    <textarea
                      id="editor-copy"
                      rows={6}
                      maxLength={MAX_COPY_LENGTH}
                      value={editorCopy}
                      onChange={(e) => setEditorCopy(e.target.value)}
                      className="w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                    />
                  </div>

                  {/* Hashtags */}
                  {editorHashtags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {editorHashtags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-brand-sage/70 px-2.5 py-1 text-xs font-semibold text-brand-dark"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Fecha y estado */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label
                        htmlFor="editor-date"
                        className="block text-xs font-semibold text-slate-600"
                      >
                        Fecha programada
                      </label>
                      <input
                        id="editor-date"
                        type="date"
                        value={editorDate}
                        onChange={(e) => setEditorDate(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-brand-primary focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="editor-status"
                        className="block text-xs font-semibold text-slate-600"
                      >
                        Estado
                      </label>
                      <select
                        id="editor-status"
                        value={editorStatus}
                        onChange={(e) =>
                          setEditorStatus(e.target.value as ContentStatus)
                        }
                        className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-brand-primary focus:outline-none"
                      >
                        <option value="borrador">Borrador</option>
                        <option value="listo">Listo para publicar</option>
                        <option value="copiado">Ya copiado</option>
                      </select>
                    </div>
                  </div>

                  {/* Acciones: Copiar en 1 toque + Guardar */}
                  <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(activeItem.id, editorCopy, editorHashtags)
                      }
                      className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-accent px-4 text-base font-bold text-white shadow-xs transition-opacity hover:opacity-95"
                    >
                      {copiedId === activeItem.id ? (
                        <>
                          <Check className="h-5 w-5" aria-hidden="true" />
                          <span>¡Texto copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-5 w-5" aria-hidden="true" />
                          <span>Copiar texto (1 toque)</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveEditor}
                      disabled={savingEdit}
                      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-brand-primary/30 bg-brand-sage/40 px-4 text-sm font-bold text-brand-dark transition-colors hover:bg-brand-sage disabled:opacity-60"
                    >
                      {savingEdit ? (
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Save className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>Guardar</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-10 text-center">
                  <Sparkles
                    className="mx-auto h-7 w-7 text-brand-primary"
                    aria-hidden="true"
                  />
                  <h2 className="mt-3 text-base font-bold text-brand-dark">
                    Tus 3 propuestas aparecerán aquí
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Escribe un producto o promo a la izquierda y pulsa &ldquo;Generar
                    3 propuestas con IA&rdquo;.
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* Historial reciente */}
          {items.length > 0 && (
            <section className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-2xs">
              <h2 className="text-sm font-extrabold text-brand-dark">
                Textos guardados recientemente ({items.length})
              </h2>
              <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {items.slice(0, 8).map((item) => {
                  const isSelected = item.id === activeItemId;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => loadItemIntoEditor(item)}
                        className={`flex w-full flex-col gap-1.5 rounded-2xl border p-3.5 text-left transition-colors ${
                          isSelected
                            ? "border-brand-primary bg-brand-sage/35"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold text-brand-dark">
                            {item.title}
                          </span>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                              STATUS_META[item.status].badgeClass
                            }`}
                          >
                            {STATUS_META[item.status].label}
                          </span>
                        </div>
                        <p className="line-clamp-2 text-xs text-slate-600">
                          {item.selected_copy || item.product_or_promo}
                        </p>
                        <span className="text-[11px] font-medium text-slate-500">
                          {item.scheduled_date
                            ? `Fecha: ${formatScheduledDateLabel(item.scheduled_date)}`
                            : "Sin fecha en calendario"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* PESTAÑA 2: CALENDARIO MENSUAL */}
      {activeTab === "calendario" && (
        <div className="space-y-5">
          {/* Cabecera del mes + botón sugerir ideas */}
          <div className="flex flex-col gap-3 rounded-3xl border border-emerald-900/10 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-center justify-between gap-2 sm:justify-start">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Mes anterior"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-brand-dark hover:bg-brand-sage/50"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <h2 className="min-w-36 text-center text-base font-extrabold text-brand-dark">
                {MONTH_NAMES[calMonth - 1]} {calYear}
              </h2>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Mes siguiente"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-brand-dark hover:bg-brand-sage/50"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleGenerateCalendar}
              disabled={generatingCalendar}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 text-sm font-bold text-white shadow-xs transition-colors hover:bg-brand-dark disabled:opacity-65"
            >
              {generatingCalendar ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Armando ideas del mes...</span>
                </>
              ) : (
                <>
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Sugerir ideas para este mes</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
            {/* Cuadrícula compacta del mes */}
            <div className="rounded-3xl border border-emerald-900/10 bg-white p-4 shadow-sm lg:col-span-5">
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-500">
                {WEEKDAYS_SHORT.map((day, idx) => (
                  <span key={`${day}-${idx}`} className="py-1">
                    {day}
                  </span>
                ))}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1">
                {calendarCells.map((day, idx) => {
                  if (day === null) {
                    return <div key={`empty-${idx}`} className="h-10" />;
                  }
                  const hasPosts = scheduledDaysSet.has(day);
                  return (
                    <div
                      key={`day-${day}`}
                      className={`flex h-10 flex-col items-center justify-center rounded-xl text-xs font-semibold ${
                        hasPosts
                          ? "bg-brand-sage text-brand-dark font-bold"
                          : "text-slate-600"
                      }`}
                    >
                      <span>{day}</span>
                      {hasPosts && (
                        <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-brand-primary" />
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-center text-xs text-slate-500">
                Los días resaltados en verde tienen textos programados.
              </p>
            </div>

            {/* Lista de publicaciones del mes */}
            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-extrabold text-brand-dark">
                  Publicaciones en {MONTH_NAMES[calMonth - 1]} (
                  {monthScheduledItems.length})
                </h3>

                {monthScheduledItems.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-600">
                    Aún no tienes textos con fecha en este mes. Pulsa{" "}
                    <strong>&ldquo;Sugerir ideas para este mes&rdquo;</strong> o
                    asigna una fecha a tus borradores.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {monthScheduledItems.map((item) => (
                      <li
                        key={item.id}
                        className="space-y-3 rounded-2xl border border-slate-200 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-lg bg-brand-cream px-2.5 py-1 text-xs font-bold text-brand-dark">
                            {formatScheduledDateLabel(item.scheduled_date!)}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                              STATUS_META[item.status].badgeClass
                            }`}
                          >
                            {STATUS_META[item.status].label}
                          </span>
                        </div>

                        <div>
                          <h4 className="text-sm font-bold text-brand-dark">
                            {item.title}
                          </h4>
                          <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-600">
                            {item.selected_copy || item.product_or_promo}
                          </p>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <input
                            aria-label={`Cambiar fecha de ${item.title}`}
                            type="date"
                            value={item.scheduled_date ?? ""}
                            disabled={updatingDateItemId === item.id}
                            onChange={(e) =>
                              handleQuickDateChange(item.id, e.target.value)
                            }
                            className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800"
                          />

                          <div className="flex flex-1 gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(
                                  item.id,
                                  item.selected_copy ?? "",
                                  item.selected_hashtags ?? []
                                )
                              }
                              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-accent px-3 text-xs font-bold text-white"
                            >
                              {copiedId === item.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5" />
                                  <span>¡Copiado!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>Copiar</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                loadItemIntoEditor(item);
                                setActiveTab("generador");
                              }}
                              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-brand-dark hover:bg-brand-sage/50"
                            >
                              <FileEdit className="h-3.5 w-3.5" />
                              <span>Editar</span>
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Textos sin fecha asignada */}
              {unscheduledItems.length > 0 && (
                <div className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-2xs">
                  <h3 className="text-sm font-extrabold text-brand-dark">
                    Sin fecha asignada ({unscheduledItems.length})
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Elige un día para mover estos textos a tu calendario.
                  </p>
                  <ul className="mt-3 space-y-2.5">
                    {unscheduledItems.slice(0, 6).map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-col gap-2 rounded-2xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <span className="truncate text-sm font-semibold text-brand-dark">
                          {item.title}
                        </span>
                        <input
                          aria-label={`Asignar fecha a ${item.title}`}
                          type="date"
                          value=""
                          disabled={updatingDateItemId === item.id}
                          onChange={(e) =>
                            handleQuickDateChange(item.id, e.target.value)
                          }
                          className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-800"
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
