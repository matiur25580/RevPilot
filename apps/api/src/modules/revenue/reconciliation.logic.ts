export type ReconciliationState = "matched" | "invoice_not_found" | "invoice_not_paid" | "amount_mismatch" | "currency_mismatch";
export function classifyPaymentEvent(invoice: { status?: string; amountMinor?: number; currency?: string } | null | undefined,event?:{amountPaidMinor?:number;currency?:string}): ReconciliationState {
  if (!invoice) return "invoice_not_found";
  if (event?.amountPaidMinor!==undefined&&invoice.amountMinor!==undefined&&event.amountPaidMinor!==invoice.amountMinor) return "amount_mismatch";
  if (event?.currency&&invoice.currency&&event.currency.toUpperCase()!==invoice.currency.toUpperCase()) return "currency_mismatch";
  return invoice.status === "paid" ? "matched" : "invoice_not_paid";
}
export function normalizeReconciliationPagination(pageValue: unknown, limitValue: unknown) {
  const page = Math.max(1, Number(pageValue) || 1);
  const limit = Math.min(100, Math.max(1, Number(limitValue) || 20));
  return { page, limit, skip: (page - 1) * limit };
}
