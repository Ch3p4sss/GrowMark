import type { AiCopyProposal, BrandProfile, BusinessDiagnostic } from "@/types/database";
import {
  clampCopyText,
  formatPen,
  MAX_COPY_LENGTH,
  normalizeHashtags,
} from "@/lib/utils/peru";
import { generateStructuredJson } from "./client";

const BASE_SYSTEM_INSTRUCTION = `Eres el asesor práctico de ventas y redes sociales de GrowMark, creado para dueños de pequeños negocios y emprendimientos en Perú.
Reglas obligatorias:
- Escribe SIEMPRE en español natural de Perú, cercano, claro y directo.
- NUNCA uses tecnicismos de marketing ni palabras en inglés como CTR, funnel, copywriting, engagement, ROI, leads, branding o reach. Usa palabras simples como "clientes", "mensajes", "pedidos", "publicaciones" y "ganancias".
- Cuando menciones dinero, usa SIEMPRE Soles peruanos con el formato "S/ 50.00".
- Recuerda que el usuario copiará y pegará sus textos manualmente en WhatsApp, Facebook o Instagram (no existe publicación automática).`;

export interface GeneratedDiagnosticResult {
  posting_frequency: string;
  ai_summary: string;
}

export async function generateBusinessDiagnostic(params: {
  brand: BrandProfile;
  monthlyBudgetPen: number;
  mainGoal: string;
  targetAudience: string;
}): Promise<GeneratedDiagnosticResult> {
  const { brand, monthlyBudgetPen, mainGoal, targetAudience } = params;

  const prompt = `Analiza el siguiente negocio peruano y entrega un diagnóstico práctico:
- Nombre del negocio: ${brand.business_name}
- Rubro: ${brand.industry}
- Presupuesto mensual aproximado para promocionar: ${formatPen(monthlyBudgetPen)}
- Objetivo principal: ${mainGoal}
- Público objetivo: ${targetAudience}

Devuelve un JSON con:
1. "posting_frequency": frecuencia semanal concreta y realista para un emprendedor ocupado (ejemplo: "3 publicaciones por semana + estados diarios de WhatsApp").
2. "ai_summary": resumen breve y accionable (máximo 900 caracteres) con 3 recomendaciones prácticas separadas por saltos de línea usando viñetas "• ", adaptadas al rubro "${brand.industry}" y al presupuesto en Soles.`;

  const result = await generateStructuredJson<{
    posting_frequency?: string;
    ai_summary?: string;
  }>({
    systemInstruction: BASE_SYSTEM_INSTRUCTION,
    prompt,
    schema: {
      type: "object",
      properties: {
        posting_frequency: { type: "string" },
        ai_summary: { type: "string" },
      },
      required: ["posting_frequency", "ai_summary"],
    },
  });

  return {
    posting_frequency:
      result.posting_frequency?.trim() || "3 publicaciones por semana",
    ai_summary:
      result.ai_summary?.trim() ||
      "• Publica fotos reales de tus productos más pedidos.\n• Comparte promociones claras con precio en Soles y tu WhatsApp.\n• Repite tus mejores horarios de atención en estados de WhatsApp.",
  };
}

export interface GeneratedCopyResult {
  title: string;
  proposals: AiCopyProposal[];
}

export async function generateCopyProposals(params: {
  brand: BrandProfile;
  diagnostic?: BusinessDiagnostic | null;
  productOrPromo: string;
  pricePen: number | null;
  tone: string;
}): Promise<GeneratedCopyResult> {
  const { brand, diagnostic, productOrPromo, pricePen, tone } = params;

  const priceLine =
    pricePen !== null ? `Precio en Soles: ${formatPen(pricePen)}` : "Sin precio específico";
  const diagnosticContext = diagnostic
    ? `Contexto del diagnóstico del negocio:
- Objetivo principal: ${diagnostic.main_goal}
- Público objetivo: ${diagnostic.target_audience}
- Frecuencia sugerida: ${diagnostic.posting_frequency}`
    : "El negocio aún no tiene diagnóstico guardado; adapta los mensajes al rubro.";

  const prompt = `Crea exactamente 3 propuestas distintas de texto para redes sociales (Facebook, Instagram o WhatsApp) para este negocio peruano:
- Negocio: ${brand.business_name}
- Rubro: ${brand.industry}
- Producto o promoción: ${productOrPromo}
- ${priceLine}
- Tono deseado: ${tone}
${diagnosticContext}

Requisitos estrictos:
- Devuelve EXACTAMENTE 3 propuestas en el arreglo "proposals".
- Cada propuesta debe tener un enfoque diferente (por ejemplo: 1. directo al beneficio, 2. cercano/conversacional, 3. urgente o promo del día).
- Cada texto ("copy") debe estar en español de Perú, listo para copiar y pegar, incluir un llamado claro a escribir por WhatsApp o hacer su pedido, y tener OBLIGATORIAMENTE menos de 1,800 caracteres (nunca superar 2,200).
- Cada propuesta incluye entre 4 y 6 hashtags relevantes en español (por ejemplo "#Lima", "#EmprendimientoPeru", más hashtags del rubro).
- "title" debe ser un título corto (máx. 60 caracteres) para identificar este contenido en el calendario.`;

  const result = await generateStructuredJson<{
    title?: string;
    proposals?: Array<{ copy?: string; hashtags?: string[] }>;
  }>({
    systemInstruction: BASE_SYSTEM_INSTRUCTION,
    prompt,
    schema: {
      type: "object",
      properties: {
        title: { type: "string" },
        proposals: {
          type: "array",
          minItems: 3,
          maxItems: 3,
          items: {
            type: "object",
            properties: {
              copy: { type: "string" },
              hashtags: {
                type: "array",
                items: { type: "string" },
              },
            },
            required: ["copy", "hashtags"],
          },
        },
      },
      required: ["title", "proposals"],
    },
  });

  const rawProposals = Array.isArray(result.proposals) ? result.proposals : [];
  const normalizedProposals: AiCopyProposal[] = [];

  for (let i = 0; i < 3; i++) {
    const item = rawProposals[i];
    const fallbackCopy = `${brand.business_name} tiene para ti: ${productOrPromo}${
      pricePen !== null ? ` a solo ${formatPen(pricePen)}` : ""
    }. Escríbenos por WhatsApp y haz tu pedido hoy mismo.`;

    normalizedProposals.push({
      id: i + 1,
      copy: clampCopyText(item?.copy || fallbackCopy, MAX_COPY_LENGTH),
      hashtags: normalizeHashtags(
        item?.hashtags?.length
          ? item.hashtags
          : ["#Peru", "#EmprendimientoPeru", "#PedidosWhatsApp"]
      ),
    });
  }

  return {
    title: (result.title?.trim() || productOrPromo.trim()).slice(0, 80),
    proposals: normalizedProposals,
  };
}

export interface GeneratedCalendarIdea {
  title: string;
  product_or_promo: string;
  tone: string;
  scheduled_date: string;
  copy: string;
  hashtags: string[];
}

export async function generateMonthlyCalendarIdeas(params: {
  brand: BrandProfile;
  diagnostic?: BusinessDiagnostic | null;
  year: number;
  month: number; // 1..12
}): Promise<GeneratedCalendarIdea[]> {
  const { brand, diagnostic, year, month } = params;
  const monthPadded = String(month).padStart(2, "0");
  const lastDay = new Date(year, month, 0).getDate();

  const monthNames = [
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
  ];
  const monthName = monthNames[month - 1] ?? "este mes";

  const diagnosticNote = diagnostic
    ? `Objetivo: ${diagnostic.main_goal}. Público: ${diagnostic.target_audience}. Frecuencia: ${diagnostic.posting_frequency}.`
    : "Enfócate en conseguir más pedidos locales por WhatsApp.";

  const prompt = `Genera un plan rápido de 6 ideas de publicación para el mes de ${monthName} de ${year} para este negocio en Perú:
- Negocio: ${brand.business_name}
- Rubro: ${brand.industry}
- ${diagnosticNote}

Requisitos:
- Distribuye las 6 fechas a lo largo del mes entre ${year}-${monthPadded}-01 y ${year}-${monthPadded}-${String(lastDay).padStart(2, "0")} en formato YYYY-MM-DD.
- Incluye variedad práctica: producto estrella, promoción semanal, testimonio o confianza, detrás de cámaras, recordatorio de delivery/WhatsApp y oferta de fin de semana.
- Cada "copy" debe estar listo para copiar y pegar (español de Perú, máximo 1,500 caracteres) y traer 4 a 5 hashtags en español.
- "tone" debe ser uno de: "cercano", "oferta", "informativo", "emotivo".`;

  const result = await generateStructuredJson<{
    ideas?: Array<{
      title?: string;
      product_or_promo?: string;
      tone?: string;
      scheduled_date?: string;
      copy?: string;
      hashtags?: string[];
    }>;
  }>({
    systemInstruction: BASE_SYSTEM_INSTRUCTION,
    prompt,
    schema: {
      type: "object",
      properties: {
        ideas: {
          type: "array",
          minItems: 4,
          maxItems: 8,
          items: {
            type: "object",
            properties: {
              title: { type: "string" },
              product_or_promo: { type: "string" },
              tone: { type: "string" },
              scheduled_date: { type: "string" },
              copy: { type: "string" },
              hashtags: { type: "array", items: { type: "string" } },
            },
            required: [
              "title",
              "product_or_promo",
              "tone",
              "scheduled_date",
              "copy",
              "hashtags",
            ],
          },
        },
      },
      required: ["ideas"],
    },
  });

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  const allowedTones = new Set(["cercano", "oferta", "informativo", "emotivo"]);
  const rawIdeas = Array.isArray(result.ideas) ? result.ideas : [];

  return rawIdeas.slice(0, 6).map((idea, index) => {
    const defaultDay = Math.min(lastDay, Math.max(1, 3 + index * 5));
    const fallbackDate = `${year}-${monthPadded}-${String(defaultDay).padStart(2, "0")}`;
    const validDate =
      idea.scheduled_date &&
      dateRegex.test(idea.scheduled_date) &&
      idea.scheduled_date.startsWith(`${year}-${monthPadded}-`)
        ? idea.scheduled_date
        : fallbackDate;

    const normalizedTone =
      idea.tone && allowedTones.has(idea.tone.toLowerCase())
        ? idea.tone.toLowerCase()
        : "cercano";

    return {
      title: (idea.title?.trim() || `Idea ${index + 1} del mes`).slice(0, 80),
      product_or_promo: (
        idea.product_or_promo?.trim() ||
        idea.title?.trim() ||
        `Publicación de ${brand.business_name}`
      ).slice(0, 140),
      tone: normalizedTone,
      scheduled_date: validDate,
      copy: clampCopyText(
        idea.copy || `Conoce lo mejor de ${brand.business_name}. Escríbenos por WhatsApp.`,
        MAX_COPY_LENGTH
      ),
      hashtags: normalizeHashtags(
        idea.hashtags?.length ? idea.hashtags : ["#Peru", "#PedidosWhatsApp"]
      ),
    };
  });
}
