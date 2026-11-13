// Shared types. The first block mirrors the FastAPI backend contracts exactly;
// change them only together with the backend.

export type Role = 'retailer' | 'distributor';
export interface User { id: number; phone: string; role: Role; retailer_id: number | null; name: string }
export interface LoginResponse { access_token: string; token_type: 'bearer'; user: User }

export type IntentType = 'order' | 'reorder' | 'price_query' | 'negotiate' | 'khata_query' | 'greeting' | 'other';
export type Language = 'en' | 'ur' | 'roman_ur' | 'mixed';
export interface IntentItem { product_id: number | null; query: string | null; qty: number | null; unit: string | null }
export interface Intent { type: IntentType; items: IntentItem[]; language: Language; raw_text: string }

export type DecisionAction = 'assist_order' | 'suggest_discount' | 'send_reminder' | 'negotiate';
export interface DecisionItem { product_id: number; name: string; qty: number; unit_price: number; line_total: number }
export interface AppliedOffer { offer_id: number; name: string; discount_amount: number }
export interface Decision { action: DecisionAction; items: DecisionItem[]; price: number; applied_offers: AppliedOffer[]; explanation: string; trace_id: string }

export interface DecisionTrace {
  id: string; created_at: string; kind: 'engine' | 'reconciliation'; action: string; retailer_id: number | null;
  inputs: Record<string, unknown>; rules_fired: string[]; outcome: Record<string, unknown>;
  explanation: string; model: string | null; prompt_version: string | null; latency_ms: number | null;
}

// ---------------------------------------------------------------------------
// Legacy Node prototype responses (legacyApi). Inferred from how the existing
// pages use them; they go away as each endpoint is ported to FastAPI.
// ---------------------------------------------------------------------------

export interface LegacyOrderItem { name: string; quantity: number }
export interface LegacyOrder {
  id: number;
  retailer: string;
  area: string;
  /** 'pending' until fulfilled; anything else is treated as done. */
  status: string;
  total: number;
  items: LegacyOrderItem[];
}

export interface LegacyProduct {
  id: number;
  name: string;
  sku: string;
  unit_price: number;
  stock_level: number;
  /** YYYY-MM-DD, or null/empty when the item has no due date. */
  expiry_date: string | null;
}

/** POST /inventory body: the raw form values, parsed by the server. */
export interface LegacyProductForm {
  name: string;
  sku: string;
  unit_price: string;
  stock_level: string;
  expiry_date: string;
}
export type LegacyProductPatch = Partial<Pick<LegacyProduct, 'unit_price' | 'stock_level'>> & {
  expiry_date?: string;
};
export interface LegacyRemoveExpiredResponse { removed: number }

export interface LegacyWebhookResponse { replies?: string[] }

export interface LegacyAnalyticsSummary { ordersThisWeek: number; valueThisWeek: number; activeRetailers: number }
export interface LegacyOrdersPerDay { day: string; orders: number }
export interface LegacyTopProduct { name: string; quantity: number }
export interface LegacyAreaSales { area: string; orders: number; fulfilled: number; value: number }
