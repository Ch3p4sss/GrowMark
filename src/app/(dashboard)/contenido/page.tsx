import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type {
  BrandProfile,
  BusinessDiagnostic,
  ContentItem,
} from "@/types/database";
import { ContentStudio } from "@/components/content/ContentStudio";

export const metadata: Metadata = {
  title: "Textos y Calendario — GrowMark",
};

export default async function ContenidoPage() {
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

  let latestDiagnostic: BusinessDiagnostic | null = null;
  let items: ContentItem[] = [];

  if (brand) {
    const [diagRes, contentRes] = await Promise.all([
      supabase
        .from("business_diagnostics")
        .select("*")
        .eq("brand_id", brand.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("content_items")
        .select("*")
        .eq("brand_id", brand.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    latestDiagnostic = (diagRes.data as BusinessDiagnostic | null) ?? null;
    items = (contentRes.data as ContentItem[] | null) ?? [];
  }

  return (
    <ContentStudio
      brand={(brand as BrandProfile | null) ?? null}
      latestDiagnostic={latestDiagnostic}
      initialItems={items}
    />
  );
}
