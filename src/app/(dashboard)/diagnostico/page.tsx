import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { BrandProfile, BusinessDiagnostic } from "@/types/database";
import { DiagnosticView } from "@/components/diagnostic/DiagnosticView";

export const metadata: Metadata = {
  title: "Diagnóstico rápido — GrowMark",
};

export default async function DiagnosticoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: brand } = await supabase
    .from("brand_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  let diagnostics: BusinessDiagnostic[] = [];
  if (brand) {
    const { data } = await supabase
      .from("business_diagnostics")
      .select("*")
      .eq("brand_id", brand.id)
      .order("created_at", { ascending: false })
      .limit(10);

    diagnostics = (data as BusinessDiagnostic[] | null) ?? [];
  }

  return (
    <DiagnosticView
      brand={(brand as BrandProfile | null) ?? null}
      initialDiagnostics={diagnostics}
    />
  );
}
