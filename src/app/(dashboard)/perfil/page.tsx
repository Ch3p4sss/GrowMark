import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { BrandProfile } from "@/types/database";
import { BrandProfileForm } from "@/components/brand/BrandProfileForm";

export const metadata: Metadata = {
  title: "Perfil de Marca — GrowMark",
};

export default async function PerfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("brand_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <BrandProfileForm
      userId={user.id}
      initialProfile={(profile as BrandProfile | null) ?? null}
    />
  );
}
