import "server-only";

import nodemailer from "nodemailer";
import { Resend } from "resend";
import { prisma } from "./db";
import {
  applyEmailVariables,
  emailLayout,
  findDefaultTemplate,
} from "./email-templates";

type SendInput = {
  to: string;
  templateKey: string;
  subject?: string;
  html?: string;
  text?: string;
  userId?: string | null;
  dedupeKey?: string | null;
};

export type MailProvider = "smtp" | "resend" | "none";
export type DeliveryStatus = "SENT" | "ACCEPTED" | "FAILED" | "SKIPPED";

export type DeliveryResult = {
  ok: boolean;
  status: DeliveryStatus;
  provider: MailProvider;
  providerMessageId?: string | null;
  error?: string;
  skipped?: boolean;
  duplicate?: boolean;
};

/** Reads an env var, trimming whitespace and any stray wrapping quotes. */
function readEnv(name: string) {
  const raw = process.env[name];
  if (!raw) return "";
  let value = raw.trim();
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
}

export type EmailConfig = {
  provider: MailProvider;
  from: string;
  fromEmail: string;
  fromDomain: string;
  smtpConfigured: boolean;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  resendConfigured: boolean;
  /** True when EMAIL_FROM uses one of Resend's test senders (resend.dev). */
  sandboxSender: boolean;
};

/**
 * Resolves the active transport. A non-empty RESEND_API_KEY is used whenever
 * SMTP is not configured, so adding a Resend key is enough to start sending.
 * No secret is ever part of this object.
 */
export function getEmailConfig(): EmailConfig {
  const smtpHost = readEnv("SMTP_HOST");
  const resendKey = readEnv("RESEND_API_KEY");
  const from =
    readEnv("EMAIL_FROM") || "Creator Research <no-reply@creatorresearch.org>";
  const angleMatch = /<([^>]+)>/.exec(from);
  const fromEmail = (angleMatch ? angleMatch[1] : from).trim().toLowerCase();
  const fromDomain = fromEmail.split("@")[1] ?? "";
  const provider: MailProvider = smtpHost
    ? "smtp"
    : resendKey
      ? "resend"
      : "none";

  return {
    provider,
    from,
    fromEmail,
    fromDomain,
    smtpConfigured: Boolean(smtpHost),
    smtpHost,
    smtpPort: Number(readEnv("SMTP_PORT") || 587),
    smtpSecure: readEnv("SMTP_SECURE") === "true",
    resendConfigured: Boolean(resendKey),
    sandboxSender: fromDomain === "resend.dev" || fromDomain.endsWith(".resend.dev"),
  };
}

export function emailTransportConfigured() {
  return getEmailConfig().provider !== "none";
}

let transporter: nodemailer.Transporter | null = null;
let resendClient: Resend | null = null;

function getTransporter() {
  const config = getEmailConfig();
  if (!config.smtpConfigured) return null;
  if (!transporter) {
    const user = readEnv("SMTP_USER");
    const pass = readEnv("SMTP_PASSWORD");
    transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpSecure,
      auth: user && pass ? { user, pass } : undefined,
    });
  }
  return transporter;
}

function getResendClient() {
  const key = readEnv("RESEND_API_KEY");
  if (!key) return null;
  if (!resendClient) resendClient = new Resend(key);
  return resendClient;
}

/** Removes anything that looks like an API key from text before it is stored. */
function redact(text: string) {
  let out = text;
  const key = readEnv("RESEND_API_KEY");
  if (key && out.includes(key)) out = out.split(key).join("re_***");
  return out.replace(/re_[A-Za-z0-9_-]{12,}/g, "re_***");
}

function htmlToText(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|h[1-6]|li)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Turns a Resend API error into an actionable, secret-free message. */
function describeResendError(
  statusCode: number | null | undefined,
  providerMessage: string,
  config: EmailConfig,
) {
  const status = statusCode ? ` (HTTP ${statusCode})` : "";
  const detail = providerMessage || "no detail returned";
  const base = `Resend rejected the message${status}: ${detail}`;

  if (/domain is not verified/i.test(detail)) {
    return `${base} — the sender domain "${config.fromDomain}" is not verified in your Resend account. Verify that domain in Resend, or set EMAIL_FROM to a verified sender (for testing, "Creator Research <onboarding@resend.dev>"). Resend's test sender only delivers to the address that owns the Resend account.`;
  }
  if (/only send testing emails to your own email address/i.test(detail)) {
    return `${base} — EMAIL_FROM uses Resend's test sender (${config.fromEmail}), which can only deliver to the email address that owns the Resend account. Verify a domain in Resend and set EMAIL_FROM to an address on it to email anyone else.`;
  }
  if (statusCode === 401 || /invalid api key|unauthorized|api key/i.test(detail)) {
    return `${base} — the Resend API key was rejected. Check RESEND_API_KEY, then restart the server.`;
  }
  if (statusCode === 403) {
    return `${base} — Resend refused the request. Check that the sender address in EMAIL_FROM is verified for this API key.`;
  }
  return base;
}

async function writeLog(
  logId: string | null,
  data: {
    status: DeliveryStatus;
    error: string | null;
    provider: string | null;
    providerMessageId?: string | null;
  },
) {
  if (!logId) return;
  try {
    await prisma.emailLog.update({
      where: { id: logId },
      data: {
        status: data.status,
        error: data.error,
        provider: data.provider,
        providerMessageId: data.providerMessageId ?? null,
      },
    });
  } catch (error) {
    console.error("[mail] could not update email log", error);
  }
}

function isUniqueViolation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

/**
 * Sends a transactional email and records every attempt in email_logs.
 * Never throws: a delivery failure must not roll back a database decision.
 *
 * ACCEPTED means the provider queued the message. It is not proof of inbox
 * delivery — only the provider dashboard/webhooks can confirm that.
 */
export async function deliverEmail(input: SendInput): Promise<DeliveryResult> {
  const subject = input.subject ?? "";
  const html = input.html ?? "";
  const text = input.text ?? htmlToText(html);
  const config = getEmailConfig();

  let logId: string | null = null;
  try {
    // Reserve the dedupe key first so concurrent actions cannot double-send.
    if (input.dedupeKey) {
      try {
        const reserved = await prisma.emailLog.create({
          data: {
            toEmail: input.to,
            templateKey: input.templateKey,
            subject,
            status: "SKIPPED",
            error: "queued",
            userId: input.userId ?? null,
            dedupeKey: input.dedupeKey,
          },
          select: { id: true },
        });
        logId = reserved.id;
      } catch (error) {
        if (isUniqueViolation(error)) {
          return {
            ok: true,
            duplicate: true,
            skipped: true,
            status: "SKIPPED",
            provider: config.provider,
            error: "A message with this deduplication key was already queued.",
          };
        }
        console.error("[mail] could not reserve dedupe key", error);
      }
    }

    if (!logId) {
      const created = await prisma.emailLog.create({
        data: {
          toEmail: input.to,
          templateKey: input.templateKey,
          subject,
          status: "SKIPPED",
          error: "queued",
          userId: input.userId ?? null,
        },
        select: { id: true },
      });
      logId = created.id;
    }
  } catch (error) {
    console.error("[mail] could not write email log", error);
  }

  if (config.provider === "none") {
    const message =
      "No email transport configured. Set RESEND_API_KEY (or SMTP_HOST with SMTP_USER/SMTP_PASSWORD) and restart the server. The message was logged only.";
    await writeLog(logId, {
      status: "SKIPPED",
      error: message,
      provider: null,
    });
    console.info(`[mail] skipped (no transport): "${subject}" to ${input.to}`);
    return {
      ok: true,
      skipped: true,
      status: "SKIPPED",
      provider: "none",
      error: message,
    };
  }

  try {
    if (config.provider === "resend") {
      const client = getResendClient();
      if (!client) {
        throw new Error("RESEND_API_KEY is empty after trimming.");
      }

      const { data, error } = await client.emails.send({
        from: config.from,
        to: [input.to],
        subject,
        html,
        text,
      });

      if (error) {
        throw new Error(
          describeResendError(error.statusCode, error.message ?? "", config),
        );
      }

      const messageId = data?.id ?? null;
      await writeLog(logId, {
        status: "ACCEPTED",
        error: null,
        provider: "resend",
        providerMessageId: messageId,
      });
      console.info(
        `[mail] accepted by Resend ${messageId ?? "(no id)"} for ${input.to}`,
      );
      return {
        ok: true,
        status: "ACCEPTED",
        provider: "resend",
        providerMessageId: messageId,
      };
    }

    const smtp = getTransporter();
    if (!smtp) {
      throw new Error("SMTP transport could not be created.");
    }
    const info = await smtp.sendMail({
      from: config.from,
      to: input.to,
      subject,
      html,
      text,
    });
    const messageId = info.messageId ?? null;
    await writeLog(logId, {
      status: "SENT",
      error: null,
      provider: "smtp",
      providerMessageId: messageId,
    });
    console.info(
      `[mail] handed to SMTP ${config.smtpHost} for ${input.to} (${messageId ?? "no id"})`,
    );
    return {
      ok: true,
      status: "SENT",
      provider: "smtp",
      providerMessageId: messageId,
    };
  } catch (error) {
    const message = redact(
      error instanceof Error ? error.message : String(error),
    ).slice(0, 800);
    console.error(`[mail] delivery failed via ${config.provider}: ${message}`);
    await writeLog(logId, {
      status: "FAILED",
      error: message,
      provider: config.provider,
    });
    return {
      ok: false,
      status: "FAILED",
      provider: config.provider,
      error: message,
    };
  }
}

/**
 * Renders an editable template from the database (falling back to the shipped
 * default), wraps it in the branded layout and sends it.
 */
export async function sendTemplateEmail(input: {
  to: string;
  templateKey: string;
  variables: Record<string, string | undefined | null>;
  userId?: string | null;
  dedupeKey?: string | null;
}): Promise<DeliveryResult> {
  const stored = await prisma.emailTemplate.findUnique({
    where: { key: input.templateKey },
  });
  const template = stored ?? findDefaultTemplate(input.templateKey);
  if (!template) {
    console.error(`[mail] unknown template ${input.templateKey}`);
    return {
      ok: false,
      status: "FAILED",
      provider: "none",
      error: `Unknown email template "${input.templateKey}".`,
    };
  }
  if (stored && !stored.isEnabled) {
    return {
      ok: true,
      skipped: true,
      status: "SKIPPED",
      provider: getEmailConfig().provider,
      error: "This email template is disabled in the moderation workspace.",
    };
  }

  const variables: Record<string, string> = {};
  for (const [key, value] of Object.entries(input.variables)) {
    variables[key] = value ?? "";
  }

  const subject = applyEmailVariables(template.subject, variables);
  const content = applyEmailVariables(template.bodyHtml, variables);

  return deliverEmail({
    to: input.to,
    templateKey: input.templateKey,
    subject,
    html: emailLayout(content),
    userId: input.userId,
    dedupeKey: input.dedupeKey,
  });
}

/** Sends the moderator-facing test email through the configured transport. */
export async function sendTestEmail(input: {
  to: string;
  requestedBy: string;
}): Promise<DeliveryResult> {
  const config = getEmailConfig();
  return sendTemplateEmail({
    to: input.to,
    templateKey: "test_email",
    variables: {
      name: input.requestedBy,
      sentAt: new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC",
      provider:
        config.provider === "resend"
          ? "Resend"
          : config.provider === "smtp"
            ? "SMTP"
            : "None configured",
      senderAddress: config.from,
    },
  });
}
