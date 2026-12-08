export const MAX_LOGO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_LOGO_MIME_TYPES = ["image/png", "image/jpeg"] as const;
export const MAX_COPY_LENGTH = 2200;

export function formatPen(amount: number): string {
  const safe = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  return `S/ ${safe.toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function clampCopyText(text: string, maxLength = MAX_COPY_LENGTH): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength - 1).trimEnd()}…`;
}

export function normalizeHashtags(rawTags: unknown): string[] {
  if (!Array.isArray(rawTags)) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of rawTags) {
    if (typeof item !== "string") continue;
    const compact = item.trim().replace(/\s+/g, "");
    if (!compact) continue;
    const tag = compact.startsWith("#") ? compact : `#${compact}`;
    const key = tag.toLowerCase();
    if (!seen.has(key) && tag.length > 1) {
      seen.add(key);
      result.push(tag);
    }
  }

  return result.slice(0, 8);
}

export const PERU_INDUSTRIES = [
  "Restaurante o comida",
  "Bodega o minimarket",
  "Ropa, calzado y accesorios",
  "Belleza, peluquería o barbería",
  "Panadería y pastelería",
  "Ferretería y hogar",
  "Tecnología y celulares",
  "Salud, botica o bienestar",
  "Servicios profesionales",
  "Otro",
] as const;

export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export interface WhatsappValidationResult {
  valid: boolean;
  normalized: string;
  localDigits: string;
  formatted: string;
  error?: string;
}

/**
 * Normaliza y valida un número de WhatsApp de Perú.
 * Acepta formatos como: "987654321", "987 654 321", "+51 987 654 321", "51987654321".
 * Devuelve siempre 11 dígitos con prefijo 51 (ej: "51987654321").
 */
export function validatePeruWhatsapp(rawInput: string): WhatsappValidationResult {
  const digitsOnly = rawInput.replace(/\D/g, "");

  let normalized = "";
  let localDigits = "";

  if (digitsOnly.length === 9 && digitsOnly.startsWith("9")) {
    localDigits = digitsOnly;
    normalized = `51${digitsOnly}`;
  } else if (digitsOnly.length === 11 && digitsOnly.startsWith("519")) {
    normalized = digitsOnly;
    localDigits = digitsOnly.slice(2);
  } else {
    return {
      valid: false,
      normalized: "",
      localDigits: digitsOnly,
      formatted: rawInput.trim(),
      error:
        "Ingresa un número de celular válido de Perú (9 dígitos empezando con 9, por ejemplo 987 654 321).",
    };
  }

  const formatted = `+51 ${localDigits.slice(0, 3)} ${localDigits.slice(
    3,
    6
  )} ${localDigits.slice(6, 9)}`;

  return {
    valid: true,
    normalized,
    localDigits,
    formatted,
  };
}

/**
 * Convierte un número guardado en BD (ej. "51987654321") a los 9 dígitos locales ("987654321")
 * para mostrar en el campo con prefijo visual +51.
 */
export function toPeruLocalDigits(storedNumber: string | null | undefined): string {
  if (!storedNumber) return "";
  const digits = storedNumber.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("51")) {
    return digits.slice(2);
  }
  return digits;
}

export function formatPeruWhatsappDisplay(rawInput: string): string {
  const result = validatePeruWhatsapp(rawInput);
  if (result.valid) {
    return result.formatted;
  }
  const digits = rawInput.replace(/\D/g, "");
  if (!digits) return "+51 9XX XXX XXX";
  const local = digits.startsWith("51") && digits.length > 9 ? digits.slice(2) : digits;
  return `+51 ${local}`;
}

export function isValidHexColor(value: string): boolean {
  return HEX_COLOR_REGEX.test(value.trim());
}

export function normalizeHexInput(value: string): string {
  const trimmed = value.trim().toUpperCase();
  if (!trimmed) return "#";
  return trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
}

export function validateLogoFile(file: File): string | null {
  const isAllowedType = (ALLOWED_LOGO_MIME_TYPES as readonly string[]).includes(
    file.type
  );

  if (!isAllowedType) {
    return "El logo debe ser una imagen PNG o JPG.";
  }

  if (file.size > MAX_LOGO_SIZE_BYTES) {
    return "El logo pesa más de 5 MB. Sube una imagen más ligera.";
  }

  return null;
}

/**
 * Determina si sobre un color HEX conviene usar texto claro u oscuro.
 */
export function getContrastTextColor(hex: string): "#FFFFFF" | "#142622" {
  if (!isValidHexColor(hex)) return "#FFFFFF";
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#142622" : "#FFFFFF";
}
