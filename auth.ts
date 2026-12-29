import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { and, count, eq, gt, lt, ne } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { adminSessions, adminUsers } from "@/db/schema";

const COOKIE = "myoder_admin";
const SESSION_DAYS = 7;

function scrypt(password: string, salt: Buffer, len = 64): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCb(password, salt, len, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [alg, saltHex, keyHex] = stored.split("$");
  if (alg !== "scrypt" || !saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const key = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return key.length === expected.length && timingSafeEqual(key, expected);
}

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

/** Creates the first administrator from ADMIN_EMAIL / ADMIN_PASSWORD when none exists yet. */
export async function ensureAdminUser(): Promise<boolean> {
  const [{ n }] = await db.select({ n: count() }).from(adminUsers);
  if (n > 0) return true;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return false;
  await db
    .insert(adminUsers)
    .values({ email, name: "Administrateur", passwordHash: await hashPassword(password) })
    .onConflictDoNothing();
  return true;
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const h = await headers();
  const proto = (h.get("x-forwarded-proto") ?? "").split(",")[0].trim();
  await db.delete(adminSessions).where(lt(adminSessions.expiresAt, new Date()));
  await db.insert(adminSessions).values({
    id: sha256(token),
    userId,
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000),
    ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
    userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
  });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: proto === "https",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export const getAdmin = cache(async () => {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token || token.length > 200) return null;
  const [row] = await db
    .select({ id: adminUsers.id, email: adminUsers.email, name: adminUsers.name })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminSessions.userId, adminUsers.id))
    .where(and(eq(adminSessions.id, sha256(token)), gt(adminSessions.expiresAt, new Date())))
    .limit(1);
  return row ?? null;
});

/** Use at the top of every admin page and server action. */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(adminSessions).where(eq(adminSessions.id, sha256(token)));
  jar.delete(COOKIE);
}

/** Logs out every other device (used after a password change). */
export async function destroyOtherSessions(userId: number) {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  const current = token ? sha256(token) : "";
  await db.delete(adminSessions).where(and(eq(adminSessions.userId, userId), ne(adminSessions.id, current)));
}
