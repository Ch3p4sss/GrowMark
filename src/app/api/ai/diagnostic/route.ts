import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateBusinessDiagnostic } from "@/lib/gemini/prompts";
import type { BrandProfile } from "@/types/database";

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
      monthly_budget_pen?: number | string;
      main_goal?: string;
      target_audience?: string;
    };

    const budgetNum = Number(body.monthly_budget_pen);
    const mainGoal = (body.main_goal ?? "").trim();
    const targetAudience = (body.target_audience ?? "").trim();

    if (!Number.isFinite(budgetNum) || budgetNum < 0) {
      return NextResponse.json(
        { error: "Ingresa un presupuesto mensual válido en Soles (0 o más)." },
        { status: 400 }
      );
    }

    if (mainGoal.length < 3) {
      return NextResponse.json(
        { error: "Selecciona o escribe tu objetivo principal." },
        { status: 400 }
      );
    }

    if (targetAudience.length < 3) {
      return NextResponse.json(
        { error: "Cuéntanos brevemente a quién le vendes." },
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
            "Primero guarda el Perfil de tu Marca en /perfil para personalizar tu diagnóstico.",
        },
        { status: 400 }
      );
    }

    const brand = brandData as BrandProfile;

    const aiResult = await generateBusinessDiagnostic({
      brand,
      monthlyBudgetPen: budgetNum,
      mainGoal,
      targetAudience,
    });

    const { data: inserted, error: insertError } = await supabase
      .from("business_diagnostics")
      .insert({
        brand_id: brand.id,
        user_id: user.id,
        monthly_budget_pen: budgetNum,
        main_goal: mainGoal,
        target_audience: targetAudience,
        posting_frequency: aiResult.posting_frequency,
        ai_summary: aiResult.ai_summary,
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: `No pudimos guardar el diagnóstico: ${insertError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ diagnostic: inserted }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "No pudimos generar el diagnóstico en este momento.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
