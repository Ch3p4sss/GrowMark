import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateMonthlyCalendarIdeas } from "@/lib/gemini/prompts";
import type { BrandProfile, BusinessDiagnostic } from "@/types/database";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Debes iniciar sesión para continuar." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      year?: number;
      month?: number;
    };

    const now = new Date();
    const year = Number(body.year) || now.getFullYear();
    const month = Number(body.month) || now.getMonth() + 1;

    if (month < 1 || month > 12 || year < 2024 || year > 2035) {
      return NextResponse.json(
        { error: "El mes seleccionado no es válido." },
        { status: 400 }
      );
    }

    const { data: brandData, error: brandError } = await supabase
      .from("brand_profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (brandError || !brandData) {
      return NextResponse.json(
        {
          error:
            "Primero guarda el Perfil de tu Marca en /perfil para sugerir tu calendario.",
        },
        { status: 400 }
      );
    }

    const brand = brandData as BrandProfile;

    const { data: latestDiagnostic } = await supabase
      .from("business_diagnostics")
      .select("*")
      .eq("brand_id", brand.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const ideas = await generateMonthlyCalendarIdeas({
      brand,
      diagnostic: (latestDiagnostic as BusinessDiagnostic | null) ?? null,
      year,
      month,
    });

    const rowsToInsert = ideas.map((idea) => ({
      brand_id: brand.id,
      user_id: user.id,
      title: idea.title,
      product_or_promo: idea.product_or_promo,
      price_pen: null,
      tone: idea.tone,
      proposals: [
        {
          id: 1,
          copy: idea.copy,
          hashtags: idea.hashtags,
        },
      ],
      selected_copy: idea.copy,
      selected_hashtags: idea.hashtags,
      scheduled_date: idea.scheduled_date,
      status: "borrador" as const,
    }));

    const { data: inserted, error: insertError } = await supabase
      .from("content_items")
      .insert(rowsToInsert)
      .select();

    if (insertError) {
      return NextResponse.json(
        { error: `No pudimos guardar las ideas del mes: ${insertError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ items: inserted ?? [] }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No pudimos generar las ideas del calendario en este momento.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
