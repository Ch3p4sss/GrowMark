import { GoogleGenAI } from "@google/genai";

export const GEMINI_FAST_MODEL = "gemini-3.8-flash";

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Falta configurar GEMINI_API_KEY en .env.local para usar las funciones de IA."
    );
  }
  return new GoogleGenAI({ apiKey });
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export async function generateStructuredJson<T>(params: {
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
}): Promise<T> {
  const ai = getGeminiClient();

  const interaction = await ai.interactions.create({
    model: GEMINI_FAST_MODEL,
    system_instruction: params.systemInstruction,
    input: params.prompt,
    store: false,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: params.schema,
    },
  });

  const outputText = interaction.output_text;
  if (!outputText) {
    throw new Error("La IA no devolvió contenido. Intenta nuevamente.");
  }

  const parsed = JSON.parse(extractJsonText(outputText)) as T;
  return parsed;
}
