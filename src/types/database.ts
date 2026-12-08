export type ContentStatus = "borrador" | "listo" | "copiado";
export type RoiStatus = "rentable" | "equilibrio" | "perdida";

export interface BrandProfile {
  id: string;
  user_id: string;
  business_name: string;
  industry: string;
  logo_url: string | null;
  primary_color: string;
  secondary_color: string;
  whatsapp_number: string;
  created_at: string;
  updated_at: string;
}

export interface BusinessDiagnostic {
  id: string;
  brand_id: string;
  user_id: string;
  monthly_budget_pen: number;
  main_goal: string;
  target_audience: string;
  posting_frequency: string;
  ai_summary: string | null;
  created_at: string;
}

export interface AiCopyProposal {
  id: number;
  copy: string;
  hashtags: string[];
}

export interface ContentItem {
  id: string;
  brand_id: string;
  user_id: string;
  title: string;
  product_or_promo: string;
  price_pen: number | null;
  tone: string;
  proposals: AiCopyProposal[];
  selected_copy: string | null;
  selected_hashtags: string[];
  scheduled_date: string | null;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface WhatsappLink {
  id: string;
  brand_id: string;
  user_id: string;
  label: string;
  prefilled_message: string;
  wa_me_url: string;
  created_at: string;
}

export interface DeliveryZone {
  id: string;
  brand_id: string;
  user_id: string;
  zone_name: string;
  center_lat: number;
  center_lng: number;
  radius_km: number;
  updated_at: string;
}

export interface RoiRecord {
  id: string;
  brand_id: string;
  user_id: string;
  period_month: string;
  investment_pen: number;
  orders_count: number;
  revenue_pen: number;
  roi_percentage: number;
  roi_status: RoiStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
