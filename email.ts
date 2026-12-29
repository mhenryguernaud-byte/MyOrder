import nodemailer, { type Transporter } from "nodemailer";
import { db } from "@/db";
import { emailLogs } from "@/db/schema";

export function smtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export function smtpFrom() {
  return process.env.SMTP_FROM || (process.env.SMTP_USER ? `MyOder <${process.env.SMTP_USER}>` : "MyOder <no-reply@myoder.com>");
}

const g = globalThis as typeof globalThis & { __myoderMailer?: Transporter };

function getTransport(): Transporter {
  if (!g.__myoderMailer) {
    const port = Number(process.env.SMTP_PORT || 587);
    g.__myoderMailer = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return g.__myoderMailer;
}

export type SendResult = { ok: boolean; status: "sent" | "failed" | "not_configured"; error?: string };

async function logEmail(values: typeof emailLogs.$inferInsert) {
  try {
    await db.insert(emailLogs).values(values);
  } catch (e) {
    console.error("[email] failed to write log", e);
  }
}

/** Sends an e-mail through SMTP and records every attempt in the e-mail log. */
export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  template: string;
  orderId?: number | null;
  replyTo?: string | null;
}): Promise<SendResult> {
  const base = {
    orderId: opts.orderId ?? null,
    recipient: opts.to,
    subject: opts.subject,
    template: opts.template,
    html: opts.html,
  };
  if (!smtpConfigured()) {
    await logEmail({ ...base, status: "not_configured", error: "SMTP non configuré (SMTP_HOST, SMTP_USER, SMTP_PASS)" });
    console.warn(`[email] SMTP not configured — "${opts.subject}" to ${opts.to} was logged but not sent.`);
    return { ok: false, status: "not_configured" };
  }
  try {
    await getTransport().sendMail({
      from: smtpFrom(),
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
      text: htmlToText(opts.html),
      replyTo: opts.replyTo ?? undefined,
    });
    await logEmail({ ...base, status: "sent" });
    return { ok: true, status: "sent" };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[email] send failed:", msg);
    await logEmail({ ...base, status: "failed", error: msg.slice(0, 500) });
    return { ok: false, status: "failed", error: msg };
  }
}

function htmlToText(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<div style="display:none[\s\S]*?<\/div>/i, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|h1|h2|h3|li)>/gi, "\n")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, "$2 ($1)")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
