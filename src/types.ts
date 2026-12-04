// Shared types. The first block mirrors the FastAPI backend contracts exactly;
// change them only together with the backend.

export type Role = 'retailer' | 'distributor';
export interface User { id: number; phone: string; role: Role; retailer_id: number | null; name: string }
export interface LoginResponse { access_token: string; token_type: 'bearer'; user: User }

export type IntentType = 'order' | 'reorder' | 'price_query' | 'negotiate' | 'khata_query' | 'greeting' | 'confirm' | 'cancel' | 'other';
export type Language = 'en' | 'ur' | 'roman_ur' | 'mixed';
export interface IntentItem { product_id: number | null; query: string | null; qty: number | null; unit: string | null }
export interface Intent { type: IntentType; items: IntentItem[]; language: Language; raw_text: string }

export type DecisionAction = 'assist_order' | 'suggest_discount' | 'send_reminder' | 'negotiate';
/** qty in pieces; unit_price = list price; net_unit_price = after offers (never below floor). */
export interface DecisionItem { product_id: number; name: string; qty: number; unit_price: number; net_unit_price: number; line_total: number }
export interface AppliedOffer { offer_id: number; name: string; discount_amount: number }
export interface Decision { action: DecisionAction; items: DecisionItem[]; price: number; applied_offers: AppliedOffer[]; explanation: string; trace_id: string }

export interface DecisionTrace {
  id: string; created_at: string; kind: 'engine' | 'reconciliation'; action: string; retailer_id: number | null;
  inputs: Record<string, unknown>; rules_fired: string[]; outcome: Record<string, unknown>;
  explanation: string; model: string | null; prompt_version: string | null; latency_ms: number | null;
}

// ---------------------------------------------------------------------------
// Retailer: /me/* (orders, khata, offers, reorder suggestions)
// Money and quantity fields are JSON numbers. Datetimes are ISO strings.
// ---------------------------------------------------------------------------

export type OrderStatus = 'pending' | 'fulfilled';
export interface OrderItem { product_id: number; name: string; quantity: number; unit_price: number; line_total: number }
export type OrderSource = 'whatsapp' | 'web';
export interface Order { id: number; status: OrderStatus; source: OrderSource; created_at: string; items: OrderItem[]; total: number }

/** POST /me/orders body. */
export interface NewOrderRequest { items: { product_id: number; quantity: number }[] }
/** `quantity` is below `requested` when it was capped at stock. */
export interface AddedLine { product_id: number; name: string; quantity: number; requested: number; unit_price: number }
export interface SkippedLine { product_id: number; name: string; reason: string }
/** Response of POST /me/orders and POST /me/orders/{id}/reorder. */
export interface PlaceOrderResponse { order: Order; added: AddedLine[]; skipped: SkippedLine[] }

export type KhataEntryType = 'debit' | 'credit' | 'adjustment';
export interface KhataEntry {
  id: number;
  created_at: string;
  entry_type: KhataEntryType;
  /** Signed: positive adds to what the retailer owes, negative reduces it. */
  amount: number;
  note: string | null;
  order_id: number | null;
  balance_after: number;
}
/** `balance` > 0 means the retailer owes the distributor. Entries newest first. */
export interface Khata { balance: number; entries: KhataEntry[] }

export interface Offer {
  offer_id: number;
  name: string;
  /** Product name, "All <category>", or "Everything". */
  applies_to: string;
  product_id: number | null;
  discount_type: 'percent' | 'flat';
  discount_value: number;
  min_qty: number;
  ends_at: string | null;
  explanation: string;
}

export interface ReorderSuggestion {
  product_id: number;
  name: string;
  unit_price: number;
  quantity: number;
  times_ordered: number;
  last_ordered_at: string;
  explanation: string;
  trace_id: string | null;
}

// ---------------------------------------------------------------------------
// Retailer: invoice reconciliation (/me/invoices)
// ---------------------------------------------------------------------------

export type InvoiceSource = 'ocr' | 'manual';
export type InvoiceStatus = 'uploaded' | 'processing' | 'extracted' | 'reconciled' | 'failed';
export type ReconciliationOutcome =
  | 'matched'
  | 'qty_mismatch'
  | 'price_mismatch'
  | 'missing_in_order'
  | 'missing_in_invoice'
  | 'total_mismatch';

export interface InvoiceSummary {
  id: number;
  created_at: string;
  source: InvoiceSource;
  status: InvoiceStatus;
  invoice_number: string | null;
  /** YYYY-MM-DD */
  invoice_date: string | null;
  total: number | null;
  order_id: number | null;
  /** Number of differences found. */
  flagged: number;
  error: string | null;
}

export interface InvoiceLine {
  id: number;
  line_no: number;
  description: string;
  product_id: number | null;
  product_name: string | null;
  quantity: number;
  unit_price: number | null;
  line_total: number | null;
}

export interface ReconciliationResult {
  id: number;
  /** null for whole-order rows (missing from invoice, total mismatch). */
  invoice_line_id: number | null;
  result: ReconciliationOutcome;
  expected: Record<string, unknown>;
  actual: Record<string, unknown>;
  explanation: string;
  trace_id: string | null;
}

export interface InvoiceTotals {
  invoice_total: number | null;
  order_total: number | null;
  khata_charged: number | null;
  matched: number;
  flagged: number;
}

export interface InvoiceDetail extends InvoiceSummary {
  lines: InvoiceLine[];
  results: ReconciliationResult[];
  order: Order | null;
  totals: InvoiceTotals;
}

export interface ManualInvoiceLineIn {
  description: string;
  product_id?: number | null;
  quantity: number;
  unit_price?: number | null;
  line_total?: number | null;
}
/** POST /me/invoices/manual body. */
export interface ManualInvoiceRequest {
  invoice_number?: string | null;
  invoice_date?: string | null;
  total?: number | null;
  order_id?: number | null;
  lines: ManualInvoiceLineIn[];
}
/** POST /me/invoices/{id}/reconcile body. null = pick the best-matching order. */
export interface ReconcileRequest { order_id: number | null }

// ---------------------------------------------------------------------------
// Distributor: /orders and /inventory
// ---------------------------------------------------------------------------

export interface DeskOrderLine { name: string; quantity: number }
export interface DeskOrder {
  id: number;
  status: OrderStatus;
  source: OrderSource;
  created_at: string;
  retailer: string;
  area: string;
  total: number;
  items: DeskOrderLine[];
}
/** GET /orders/products: the stock sidebar. */
export interface StockLevel {
  id: number;
  name: string;
  stock_level: number;
  /** Due within 30 days, or already past. */
  expiry_flag: boolean;
  /** YYYY-MM-DD, or null when the item has no due date. */
  expiry_date: string | null;
}
export interface FulfilResponse { id: number; status: OrderStatus }

export interface Product {
  id: number;
  name: string;
  sku: string;
  category: string | null;
  unit_price: number;
  price_floor: number | null;
  /** Pieces per carton/peti; null = not sold by the carton. */
  pack_size: number | null;
  stock_level: number;
  expiry_flag: boolean;
  /** YYYY-MM-DD, or null when the item has no due date. */
  expiry_date: string | null;
  active: boolean;
}
/** POST /inventory body: the raw form values, parsed by the server. */
export interface ProductForm {
  name: string;
  sku: string;
  unit_price: string;
  stock_level: string;
  /** Pieces per carton/peti; '' = not sold by the carton. */
  pack_size: string;
  expiry_date: string;
}
/** PATCH /inventory/{id} body. An empty expiry_date clears the date. */
export type ProductPatch = Partial<Pick<Product, 'name' | 'unit_price' | 'stock_level'>> & {
  expiry_date?: string;
};
export interface RemoveExpiredResponse { removed: number; items: string[] }

// ---------------------------------------------------------------------------
// Chat simulator: POST /dev/simulate (backend app/messaging/types.py, SimulateResult)
// ---------------------------------------------------------------------------

export type ConversationStage = 'idle' | 'awaiting_confirm' | 'awaiting_clarify' | 'menu';
export interface ProductMatch { product_id: number; name: string; score: number }
export interface SimulateDebug {
  language: Language | null;
  stage: ConversationStage;
  intent: Intent | null;
  matches: Record<string, ProductMatch[]>;
  decision: Decision | null;
}
export interface SimulateResult { replies: string[]; debug: SimulateDebug }


// ---------------------------------------------------------------------------
// In-app chat with the ordering agent: GET/POST /messages, WS /messages/ws
// (backend app/messaging/types.py ChatMessage; protocol in app/routers/messages.py)
// ---------------------------------------------------------------------------

export interface ChatMessage {
  id: number;
  /** The app's id for a message it sent; null for the agent's messages. */
  client_id: string | null;
  /** in = from the retailer, out = from the agent. */
  direction: 'in' | 'out';
  text: string;
  created_at: string;
}

/** Frames the server sends on the chat WebSocket. */
export type ChatServerFrame =
  | { type: 'ready' }
  | { type: 'pong' }
  | { type: 'message'; message: ChatMessage }
  | { type: 'ack'; id: string; message: ChatMessage }
  | { type: 'error'; id: string | null; error: string };

// ---------------------------------------------------------------------------
// Distributor: retailers and khata payments (backend app/routers/retailers.py)
// ---------------------------------------------------------------------------

export interface RetailerAccount {
  id: number;
  name: string;
  phone: string;
  area: string;
  segment: string | null;
  /** Khata balance: positive = the shop owes the distributor. */
  balance: number;
}
/** POST /retailers/{id}/payments response. */
export interface PaymentRecorded {
  id: number;
  retailer_id: number;
  amount: number;
  note: string | null;
  created_at: string;
  /** The shop's balance after this payment. */
  balance: number;
}

// ---------------------------------------------------------------------------
// Distributor: demand overview (backend app/routers/analytics.py)
// ---------------------------------------------------------------------------

export interface AnalyticsSummary { ordersThisWeek: number; valueThisWeek: number; activeRetailers: number }
export interface OrdersOnDay { day: string; orders: number }
export interface TopProduct { name: string; quantity: number }

// ---------------------------------------------------------------------------
// Distributor: trace explorer (backend app/routers/traces.py)
// ---------------------------------------------------------------------------

export type TraceKind = 'engine' | 'reconciliation';
export interface TraceSummary {
  id: string;
  created_at: string;
  kind: TraceKind;
  action: string;
  retailer_id: number | null;
  retailer: string | null;
  explanation: string;
  /** The language model that worded the explanation; null = template. */
  model: string | null;
  prompt_version: string | null;
  latency_ms: number | null;
}
export interface TracePage { total: number; actions: string[]; traces: TraceSummary[] }
export interface TraceDetail extends TraceSummary {
  inputs: Record<string, unknown>;
  rules_fired: string[];
  outcome: Record<string, unknown>;
}
