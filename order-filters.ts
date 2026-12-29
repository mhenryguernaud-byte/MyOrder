import { eq, ilike, isNotNull, isNull, or, sql, type SQL } from "drizzle-orm";
import { orders } from "@/db/schema";
import { STATUS_CODES } from "@/lib/constants";

export type OrderFilters = { q?: string; status?: string; from?: string; to?: string; paid?: string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Admin filters: order number / customer / email / phone, status, date range (Haiti time), paid. */
export function orderConditions(f: OrderFilters): SQL[] {
  const conds: SQL[] = [];
  const q = f.q?.trim().slice(0, 100);
  if (q) {
    const term = `%${q.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
    conds.push(or(ilike(orders.orderNumber, term), ilike(orders.customerName, term), ilike(orders.email, term), ilike(orders.phone, term))!);
  }
  if (f.status && STATUS_CODES.includes(f.status)) conds.push(eq(orders.status, f.status));
  if (f.from && DATE_RE.test(f.from)) {
    conds.push(sql`${orders.createdAt} >= (${f.from}::date::timestamp at time zone 'America/Port-au-Prince')`);
  }
  if (f.to && DATE_RE.test(f.to)) {
    conds.push(sql`${orders.createdAt} < ((${f.to}::date + 1)::timestamp at time zone 'America/Port-au-Prince')`);
  }
  if (f.paid === "yes") conds.push(isNotNull(orders.paidAt));
  if (f.paid === "no") conds.push(isNull(orders.paidAt));
  return conds;
}
