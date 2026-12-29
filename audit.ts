import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { clientIp } from "@/lib/rate-limit";

/** Change history — every sensitive admin action is recorded here. */
export async function audit(
  actor: string,
  action: string,
  entityType: string,
  entityId?: string | number | null,
  details?: Record<string, unknown>,
) {
  try {
    const ip = await clientIp().catch(() => null);
    await db.insert(auditLogs).values({
      actor,
      action,
      entityType,
      entityId: entityId === null || entityId === undefined ? null : String(entityId),
      details: details ?? null,
      ip,
    });
  } catch (e) {
    console.error("[audit] failed to write log", e);
  }
}
