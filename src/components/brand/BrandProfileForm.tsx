"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  MessageCircle,
  Palette,
  Save,
  Store,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { BrandProfile } from "@/types/database";
import {
  formatPeruWhatsappDisplay,
  getContrastTextColor,
  isValidHexColor,
  normalizeHexInput,
  PERU_INDUSTRIES,
  toPeruLocalDigits,
  validateLogoFile,
  validatePeruWhatsapp,
} from "@/lib/utils/peru";

interface BrandProfileFormProps {
  userId: string;
  initialProfile: BrandProfile | null;
}

const PRESET_PALETTES = [
  { name: "GrowMark", primary: "#0B6B57", secondary: "#E87A48" },
  { name: "Cafetería", primary: "#5C3A21", secondary: "#D9822B" },
  { name: "Moda", primary: "#1F2937", secondary: "#EC4899" },
  { name: "Fresco", primary: "#0F766E", secondary: "#F59E0B" },
];

function getInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "GM";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function getInitialIndustrySelection(industry: string | undefined): {
  selected: string;
  custom: string;
} {
  if (!industry) return { selected: "", custom: "" };
  const match = PERU_INDUSTRIES.find(
    (item) => item !== "Otro" && item.toLowerCase() === industry.toLowerCase()
  );
  if (match) {
    return { selected: match, custom: "" };
  }
  return { selected: "Otro", custom: industry };
}

export function BrandProfileForm({
  userId,
  initialProfile,
}: BrandProfileFormProps) {
  const initialIndustry = getInitialIndustrySelection(initialProfile?.industry);

  const [hasSavedProfile, setHasSavedProfile] = useState(
    Boolean(initialProfile)
  );
  const [businessName, setBusinessName] = useState(
    initialProfile?.business_name ?? ""
  );
  const [selectedIndustry, setSelectedIndustry] = useState(
    initialIndustry.selected
  );
  const [customIndustry, setCustomIndustry] = useState(initialIndustry.custom);
  const [primaryColor, setPrimaryColor] = useState(
    initialProfile?.primary_color ?? "#0B6B57"
  );
  const [secondaryColor, setSecondaryColor] = useState(
    initialProfile?.secondary_color ?? "#E87A48"
  );
  const [whatsappInput, setWhatsappInput] = useState(
    toPeruLocalDigits(initialProfile?.whatsapp_number)
  );

  const [savedLogoUrl, setSavedLogoUrl] = useState<string | null>(
    initialProfile?.logo_url ?? null
  );
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [removeLogoRequested, setRemoveLogoRequested] = useState(false);

  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const effectiveIndustry =
    selectedIndustry === "Otro" ? customIndustry.trim() : selectedIndustry;
  const activeLogoUrl = removeLogoRequested
    ? null
    : localPreviewUrl ?? savedLogoUrl;

  const previewPrimary = isValidHexColor(primaryColor)
    ? primaryColor
    : "#0B6B57";
  const previewSecondary = isValidHexColor(secondaryColor)
    ? secondaryColor
    : "#E87A48";
  const primaryTextColor = getContrastTextColor(previewPrimary);
  const secondaryTextColor = getContrastTextColor(previewSecondary);

  function handleLogoChange(event: React.ChangeEvent<HTMLInputElement>) {
    setErrorMessage(null);
    setSuccessMessage(null);

    const file = event.target.files?.[0];
    if (!file) return;

    const validationError = validateLogoFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
    }

    const preview = URL.createObjectURL(file);
    setLogoFile(file);
    setLocalPreviewUrl(preview);
    setRemoveLogoRequested(false);
  }

  function handleRemoveLogo() {
    setErrorMessage(null);
    setSuccessMessage(null);
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
    }
    setLocalPreviewUrl(null);
    setLogoFile(null);
    setRemoveLogoRequested(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedName = businessName.trim();
    if (trimmedName.length < 2) {
      setErrorMessage(
        "Escribe el nombre de tu negocio (al menos 2 caracteres)."
      );
      return;
    }

    if (effectiveIndustry.length < 2) {
      setErrorMessage("Elige o escribe el rubro de tu negocio.");
      return;
    }

    const normalizedPrimary = normalizeHexInput(primaryColor);
    const normalizedSecondary = normalizeHexInput(secondaryColor);

    if (!isValidHexColor(normalizedPrimary)) {
      setErrorMessage(
        "El color primario debe tener formato HEX válido, por ejemplo #0B6B57."
      );
      return;
    }

    if (!isValidHexColor(normalizedSecondary)) {
      setErrorMessage(
        "El color secundario debe tener formato HEX válido, por ejemplo #E87A48."
      );
      return;
    }

    const whatsappCheck = validatePeruWhatsapp(whatsappInput);
    if (!whatsappCheck.valid) {
      setErrorMessage(
        whatsappCheck.error ?? "Revisa el número de WhatsApp ingresado."
      );
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      let finalLogoUrl: string | null = removeLogoRequested
        ? null
        : savedLogoUrl;

      if (logoFile) {
        const ext = logoFile.type === "image/png" ? "png" : "jpg";
        const filePath = `${userId}/logo.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("brand-logos")
          .upload(filePath, logoFile, {
            cacheControl: "3600",
            upsert: true,
            contentType: logoFile.type,
          });

        if (uploadError) {
          setErrorMessage(
            `No pudimos subir tu logo: ${uploadError.message}. Intenta de nuevo.`
          );
          return;
        }

        const { data: publicUrlData } = supabase.storage
          .from("brand-logos")
          .getPublicUrl(filePath);

        finalLogoUrl = `${publicUrlData.publicUrl}?v=${Date.now()}`;
      }

      const { data: savedRow, error: upsertError } = await supabase
        .from("brand_profiles")
        .upsert(
          {
            user_id: userId,
            business_name: trimmedName,
            industry: effectiveIndustry,
            logo_url: finalLogoUrl,
            primary_color: normalizedPrimary,
            secondary_color: normalizedSecondary,
            whatsapp_number: whatsappCheck.normalized,
          },
          { onConflict: "user_id" }
        )
        .select()
        .single();

      if (upsertError) {
        setErrorMessage(
          `No pudimos guardar tu perfil de marca: ${upsertError.message}`
        );
        return;
      }

      const updatedProfile = savedRow as BrandProfile;
      setHasSavedProfile(true);
      setPrimaryColor(updatedProfile.primary_color);
      setSecondaryColor(updatedProfile.secondary_color);
      setWhatsappInput(toPeruLocalDigits(updatedProfile.whatsapp_number));
      setSavedLogoUrl(updatedProfile.logo_url);
      setRemoveLogoRequested(false);
      setLogoFile(null);
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
        setLocalPreviewUrl(null);
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setSuccessMessage(
        hasSavedProfile
          ? "¡Listo! Actualizamos el perfil de tu marca."
          : "¡Excelente! Ya guardamos el perfil de tu marca."
      );
    } catch {
      setErrorMessage(
        "Ocurrió un problema de conexión al guardar. Intenta nuevamente."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-sage px-3 py-1 text-xs font-semibold text-brand-dark">
          <Store className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
          <span>{hasSavedProfile ? "Perfil guardado" : "Paso 1 de tu negocio"}</span>
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-brand-dark sm:text-3xl">
          Perfil de tu Marca
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          Guarda el nombre, logo, colores y WhatsApp de tu negocio una sola vez.
          Usaremos estos datos para personalizar tus mensajes y enlaces.
        </p>
      </div>

      {/* Grilla responsive: Vista previa arriba en móvil, lateral derecha en escritorio */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Vista previa en vivo */}
        <section
          aria-label="Vista previa de tu marca"
          className="lg:order-2 lg:col-span-5 lg:sticky lg:top-6"
        >
          <div className="overflow-hidden rounded-3xl border border-emerald-900/10 bg-white shadow-sm">
            <div
              className="p-5 transition-colors"
              style={{
                backgroundColor: previewPrimary,
                color: primaryTextColor,
              }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                Vista previa de tu marca
              </p>

              <div className="mt-4 flex items-center gap-3.5">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white/30 bg-white shadow-xs">
                  {activeLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={activeLogoUrl}
                      alt={`Logo de ${businessName.trim() || "tu negocio"}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span
                      className="text-xl font-extrabold"
                      style={{ color: previewPrimary }}
                    >
                      {getInitials(businessName)}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-lg font-extrabold leading-tight">
                    {businessName.trim() || "Nombre de tu negocio"}
                  </h2>
                  <p className="mt-0.5 truncate text-xs opacity-90">
                    {effectiveIndustry || "Tu rubro comercial"}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                <span className="font-semibold text-brand-dark">
                  Colores elegidos
                </span>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1 font-mono text-[11px] text-slate-700">
                    <span
                      className="h-3 w-3 rounded-full border border-black/10"
                      style={{ backgroundColor: previewPrimary }}
                    />
                    {previewPrimary}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1 font-mono text-[11px] text-slate-700">
                    <span
                      className="h-3 w-3 rounded-full border border-black/10"
                      style={{ backgroundColor: previewSecondary }}
                    />
                    {previewSecondary}
                  </span>
                </div>
              </div>

              <div
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold shadow-2xs transition-colors"
                style={{
                  backgroundColor: previewSecondary,
                  color: secondaryTextColor,
                }}
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  WhatsApp: {formatPeruWhatsappDisplay(whatsappInput)}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Formulario principal */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-sm sm:p-6 lg:order-1 lg:col-span-7"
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

          {/* Nombre del negocio */}
          <div className="space-y-1.5">
            <label
              htmlFor="business-name"
              className="block text-sm font-semibold text-brand-dark"
            >
              Nombre de tu negocio
            </label>
            <input
              id="business-name"
              name="business_name"
              type="text"
              required
              maxLength={80}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Ej. Juguería La Esquina o Moda Sol"
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
          </div>

          {/* Rubro */}
          <div className="space-y-2">
            <label
              htmlFor="industry-select"
              className="block text-sm font-semibold text-brand-dark"
            >
              Rubro o giro del negocio
            </label>
            <select
              id="industry-select"
              name="industry_select"
              value={selectedIndustry}
              onChange={(e) => setSelectedIndustry(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            >
              <option value="">Selecciona un rubro...</option>
              {PERU_INDUSTRIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            {selectedIndustry === "Otro" && (
              <input
                id="industry-custom"
                name="industry_custom"
                type="text"
                maxLength={80}
                value={customIndustry}
                onChange={(e) => setCustomIndustry(e.target.value)}
                placeholder="Escribe tu rubro (ej. Florería, Veterinaria...)"
                className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            )}
          </div>

          {/* Logo */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-brand-dark">
              Logo de tu negocio{" "}
              <span className="font-normal text-slate-500">(opcional)</span>
            </span>

            <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-slate-300 bg-brand-cream/50 p-4 sm:flex-row sm:items-center">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {activeLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeLogoUrl}
                    alt="Vista previa del logo"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus
                    className="h-6 w-6 text-slate-400"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs leading-relaxed text-slate-600">
                  Sube tu logo en formato <strong>PNG</strong> o{" "}
                  <strong>JPG</strong> (máximo 5 MB).
                </p>

                <div className="flex flex-wrap gap-2">
                  <label
                    htmlFor="brand-logo-input"
                    className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand-sage px-3.5 text-sm font-bold text-brand-dark transition-colors hover:bg-emerald-200/70"
                  >
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    <span>{activeLogoUrl ? "Cambiar logo" : "Subir logo"}</span>
                  </label>
                  <input
                    ref={fileInputRef}
                    id="brand-logo-input"
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={handleLogoChange}
                    className="sr-only"
                  />

                  {activeLogoUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Quitar</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Colores de marca */}
          <div className="space-y-3">
            <div className="flex items-center gap-1.5">
              <Palette
                className="h-4 w-4 text-brand-primary"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-brand-dark">
                Colores de tu marca
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Color primario */}
              <div className="space-y-1.5">
                <label
                  htmlFor="primary-color-hex"
                  className="block text-xs font-semibold text-slate-600"
                >
                  Color principal (HEX)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    aria-label="Selector visual de color principal"
                    type="color"
                    value={previewPrimary}
                    onChange={(e) =>
                      setPrimaryColor(e.target.value.toUpperCase())
                    }
                    className="h-12 w-12 shrink-0 cursor-pointer rounded-xl border border-slate-300 bg-white p-1"
                  />
                  <input
                    id="primary-color-hex"
                    name="primary_color"
                    type="text"
                    maxLength={7}
                    value={primaryColor}
                    onChange={(e) =>
                      setPrimaryColor(normalizeHexInput(e.target.value))
                    }
                    placeholder="#0B6B57"
                    className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 font-mono text-base uppercase text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                  />
                </div>
              </div>

              {/* Color secundario */}
              <div className="space-y-1.5">
                <label
                  htmlFor="secondary-color-hex"
                  className="block text-xs font-semibold text-slate-600"
                >
                  Color secundario (HEX)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    aria-label="Selector visual de color secundario"
                    type="color"
                    value={previewSecondary}
                    onChange={(e) =>
                      setSecondaryColor(e.target.value.toUpperCase())
                    }
                    className="h-12 w-12 shrink-0 cursor-pointer rounded-xl border border-slate-300 bg-white p-1"
                  />
                  <input
                    id="secondary-color-hex"
                    name="secondary_color"
                    type="text"
                    maxLength={7}
                    value={secondaryColor}
                    onChange={(e) =>
                      setSecondaryColor(normalizeHexInput(e.target.value))
                    }
                    placeholder="#E87A48"
                    className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 font-mono text-base uppercase text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                  />
                </div>
              </div>
            </div>

            {/* Combinaciones sugeridas */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-slate-500">Sugeridos:</span>
              {PRESET_PALETTES.map((palette) => (
                <button
                  key={palette.name}
                  type="button"
                  onClick={() => {
                    setPrimaryColor(palette.primary);
                    setSecondaryColor(palette.secondary);
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-brand-primary/40 hover:bg-brand-sage/40"
                >
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: palette.primary }}
                  />
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: palette.secondary }}
                  />
                  <span>{palette.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* WhatsApp Perú */}
          <div className="space-y-1.5">
            <label
              htmlFor="whatsapp-number"
              className="block text-sm font-semibold text-brand-dark"
            >
              Número de WhatsApp (Perú)
            </label>
            <div className="flex items-stretch">
              <span className="inline-flex min-h-12 items-center rounded-l-xl border border-r-0 border-slate-300 bg-slate-50 px-3.5 text-sm font-bold text-brand-dark">
                🇵🇪 +51
              </span>
              <input
                id="whatsapp-number"
                name="whatsapp_number"
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                required
                value={whatsappInput}
                onChange={(e) => setWhatsappInput(e.target.value)}
                placeholder="987 654 321"
                className="min-h-12 min-w-0 flex-1 rounded-r-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>
            <p className="text-xs text-slate-500">
              Ingresa los 9 dígitos de tu celular en Perú (empieza con 9). Lo
              guardamos listo para tus enlaces directos de WhatsApp.
            </p>
          </div>

          {/* Botón guardar */}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-base font-bold text-white shadow-xs transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-65"
          >
            {saving ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Guardando perfil...</span>
              </>
            ) : (
              <>
                <Save className="h-5 w-5" aria-hidden="true" />
                <span>
                  {hasSavedProfile
                    ? "Guardar cambios del perfil"
                    : "Guardar mi Perfil de Marca"}
                </span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
