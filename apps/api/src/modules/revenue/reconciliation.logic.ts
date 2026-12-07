export type ReconciliationState = "matched" | "invoice_not_found" | "invoice_not_paid";
export function classifyPaymentEvent(invoice: { status?: string } | null | undefined): ReconciliationState {
  if (!invoice) return "invoice_not_found";
  return invoice.status === "paid" ? "matched" : "invoice_not_paid";
}
export function normalizeReconciliationPagination(pageValue: unknown, limitValue: unknown) {
  const page = Math.max(1, Number(pageValue) || 1);
  const limit = Math.min(100, Math.max(1, Number(limitValue) || 20));
  return { page, limit, skip: (page - 1) * limit };
}
