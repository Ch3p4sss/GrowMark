import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateCopyProposals } from "@/lib/gemini/prompts";
import type { BrandProfile, BusinessDiagnostic } from "@/types/database";
import { MAX_COPY_LENGTH } from "@/lib/utils/peru";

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
      product_or_promo?: string;
      price_pen?: number | string | null;
      tone?: string;
      scheduled_date?: string | null;
    };

    const productOrPromo = (body.product_or_promo ?? "").trim();
    const tone = (body.tone ?? "cercano").trim() || "cercano";
    const scheduledDate =
      body.scheduled_date && /^\d{4}-\d{2}-\d{2}$/.test(body.scheduled_date)
        ? body.scheduled_date
        : null;

    if (productOrPromo.length < 3) {
      return NextResponse.json(
        { error: "Describe brevemente el producto o promoción que quieres anunciar." },
        { status: 400 }
      );
    }

    let pricePen: number | null = null;
    if (
      body.price_pen !== null &&
      body.price_pen !== undefined &&
      String(body.price_pen).trim() !== ""
    ) {
      const parsedPrice = Number(body.price_pen);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        return NextResponse.json(
          { error: "El precio en Soles debe ser un número válido (0 o más)." },
          { status: 400 }
        );
      }
      pricePen = parsedPrice;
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
            "Primero guarda el Perfil de tu Marca en /perfil para generar textos personalizados.",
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

    const aiResult = await generateCopyProposals({
      brand,
      diagnostic: (latestDiagnostic as BusinessDiagnostic | null) ?? null,
      productOrPromo,
      pricePen,
      tone,
    });

    // Validación estricta US19: exactamente 3 propuestas y <= 2200 caracteres cada una
    if (
      aiResult.proposals.length !== 3 ||
      aiResult.proposals.some((p) => p.copy.length > MAX_COPY_LENGTH)
    ) {
      return NextResponse.json(
        {
          error:
            "No pudimos validar las 3 propuestas generadas. Intenta nuevamente.",
        },
        { status: 500 }
      );
    }

    const firstProposal = aiResult.proposals[0];

    const { data: inserted, error: insertError } = await supabase
      .from("content_items")
      .insert({
        brand_id: brand.id,
        user_id: user.id,
        title: aiResult.title,
        product_or_promo: productOrPromo,
        price_pen: pricePen,
        tone,
        proposals: aiResult.proposals,
        selected_copy: firstProposal.copy,
        selected_hashtags: firstProposal.hashtags,
        scheduled_date: scheduledDate,
        status: "borrador",
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: `No pudimos guardar las propuestas: ${insertError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ item: inserted }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No pudimos generar las propuestas en este momento.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
