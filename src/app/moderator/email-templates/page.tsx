import type { Metadata } from "next";
import { Mail, Send } from "lucide-react";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getEmailConfig } from "@/lib/mail";
import { PageHeader, Alert } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { ActionForm } from "@/components/ui/action-form";
import { CheckboxRow, Field, Input, Textarea } from "@/components/ui/form";
import { sendTestEmailAction, updateEmailTemplateAction } from "@/lib/actions/moderator";

export const metadata: Metadata = { title: "Email Templates" };

const STATUS_TONE: Record<string, BadgeTone> = {
  ACCEPTED: "success",
  SENT: "success",
  FAILED: "danger",
  SKIPPED: "neutral",
};

function timestamp(date: Date) {
  return date.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

export default async function EmailTemplatesPage() {
  await requireModerator();

  const [templates, logs] = await Promise.all([
    prisma.emailTemplate.findMany({ orderBy: { name: "asc" } }),
    prisma.emailLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  const config = getEmailConfig();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="Email templates"
        description="Every transactional email is rendered from these templates and wrapped in the branded Creator Research layout."
      />

      <Card>
        <CardHeader
          eyebrow="Delivery"
          title={
            <span className="flex items-center gap-2">
              <Send className="h-4 w-4 text-navy-500" /> Transport &amp; test email
            </span>
          }
          action={
            config.provider === "resend" ? (
              <Badge tone="success">Resend</Badge>
            ) : config.provider === "smtp" ? (
              <Badge tone="success">SMTP</Badge>
            ) : (
              <Badge tone="danger">Not configured</Badge>
            )
          }
        />
        <CardBody className="space-y-4">
          {config.provider === "none" ? (
            <Alert tone="danger" title="No email transport is configured">
              Set <code className="font-mono text-[11px]">RESEND_API_KEY</code> (or{" "}
              <code className="font-mono text-[11px]">SMTP_HOST</code> with{" "}
              <code className="font-mono text-[11px]">SMTP_USER</code> and{" "}
              <code className="font-mono text-[11px]">SMTP_PASSWORD</code>) in the environment, then
              restart the server. Until then every message is recorded as SKIPPED in the email log.
            </Alert>
          ) : null}

          <dl className="grid gap-x-8 gap-y-2 text-[12.5px] sm:grid-cols-2">
            <div className="flex justify-between gap-4 border-b border-line/70 pb-2">
              <dt className="text-ink/50">Transport</dt>
              <dd className="font-medium text-navy-900">
                {config.provider === "resend"
                  ? "Resend API"
                  : config.provider === "smtp"
                    ? `SMTP (${config.smtpHost}:${config.smtpPort})`
                    : "None"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-line/70 pb-2">
              <dt className="text-ink/50">Sender</dt>
              <dd className="font-mono text-[11.5px] text-navy-900">{config.fromEmail}</dd>
            </div>
          </dl>

          {config.sandboxSender ? (
            <Alert tone="warning" title="Resend test sender in use">
              <span className="font-mono text-[11.5px]">{config.fromEmail}</span> is Resend&apos;s
              shared test sender. It only delivers to the email address that owns the Resend account.
              To email anyone else, verify your own domain in Resend and set{" "}
              <code className="font-mono text-[11px]">EMAIL_FROM</code> to an address on it.
            </Alert>
          ) : null}

          <p className="text-[12px] leading-6 text-ink/55">
            A successful request means the provider <strong>accepted</strong> the message for
            delivery. It does not by itself prove it reached an inbox — check the Resend dashboard
            for delivered, bounced or complained status.
          </p>

          <div className="border-t border-line pt-4">
            <ActionForm
              action={sendTestEmailAction}
              submitLabel="Send test email"
              pendingLabel="Sending…"
              successTitle="Test email sent"
              className="max-w-xl"
            >
              <Field
                label="Recipient email"
                htmlFor="test-email-to"
                required
                hint="The message is sent through the configured transport and recorded in the email log below."
              >
                <Input
                  id="test-email-to"
                  name="to"
                  type="email"
                  placeholder="you@example.com"
                  maxLength={160}
                  required
                />
              </Field>
            </ActionForm>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          eyebrow="Email log"
          title="Recent delivery attempts"
          description="Every attempt is recorded with its provider outcome and error detail. API keys are never written to the log."
        />
        <CardBody className="p-0">
          {logs.length === 0 ? (
            <p className="px-5 py-6 text-[12.5px] text-ink/55">No email attempts recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-[12px]">
                <thead>
                  <tr className="border-b border-line text-2xs uppercase tracking-[0.1em] text-ink/45">
                    <th className="px-5 py-2.5 font-semibold">When</th>
                    <th className="px-5 py-2.5 font-semibold">Recipient</th>
                    <th className="px-5 py-2.5 font-semibold">Template</th>
                    <th className="px-5 py-2.5 font-semibold">Status</th>
                    <th className="px-5 py-2.5 font-semibold">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-b border-line/60 align-top last:border-0">
                      <td className="whitespace-nowrap px-5 py-2.5 text-ink/60">{timestamp(log.createdAt)}</td>
                      <td className="px-5 py-2.5 text-navy-900">{log.toEmail}</td>
                      <td className="px-5 py-2.5 font-mono text-[11px] text-ink/70">{log.templateKey}</td>
                      <td className="px-5 py-2.5">
                        <Badge tone={STATUS_TONE[log.status] ?? "neutral"}>{log.status}</Badge>
                      </td>
                      <td className="px-5 py-2.5 text-ink/60">
                        {log.error ? (
                          <span className="block max-w-[38rem] leading-5">{log.error}</span>
                        ) : log.providerMessageId ? (
                          <span className="font-mono text-[11px]">
                            {log.provider} · {log.providerMessageId}
                          </span>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      <div className="border border-navy-200 bg-navy-50/60 px-4 py-3 text-[12px] leading-6 text-navy-900">
        Variables use double braces, for example <code className="font-mono text-[11px]">{"{{name}}"}</code>,{" "}
        <code className="font-mono text-[11px]">{"{{paperTitle}}"}</code>,{" "}
        <code className="font-mono text-[11px]">{"{{paperId}}"}</code>. Unknown variables are left
        untouched, and values are HTML-escaped except the reviewer comments block and certificate link.
      </div>

      <div className="space-y-4">
        {templates.map((template) => (
          <Card key={template.id}>
            <CardHeader
              eyebrow={template.key}
              title={
                <span className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-navy-500" /> {template.name}
                </span>
              }
              action={template.isEnabled ? <Badge tone="success">Enabled</Badge> : <Badge tone="neutral">Disabled</Badge>}
            />
            <CardBody>
              <details>
                <summary className="cursor-pointer text-[12px] font-medium text-accent hover:text-navy-900">
                  Edit template
                </summary>
                <div className="mt-4">
                  <ActionForm action={updateEmailTemplateAction} submitLabel="Save email template">
                    <input type="hidden" name="id" value={template.id} />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Template name" htmlFor={`name-${template.id}`}>
                        <Input id={`name-${template.id}`} name="name" defaultValue={template.name} maxLength={120} />
                      </Field>
                      <Field label="Subject line" htmlFor={`subject-${template.id}`} required>
                        <Input id={`subject-${template.id}`} name="subject" defaultValue={template.subject} maxLength={200} required />
                      </Field>
                    </div>
                    <Field label="HTML body" htmlFor={`body-${template.id}`} required hint="Rendered inside the branded email layout.">
                      <Textarea
                        id={`body-${template.id}`}
                        name="bodyHtml"
                        defaultValue={template.bodyHtml}
                        rows={12}
                        className="font-mono text-[11.5px] leading-5"
                        required
                      />
                    </Field>
                    <CheckboxRow
                      id={`enabled-${template.id}`}
                      name="isEnabled"
                      defaultChecked={template.isEnabled}
                      label="Send this email"
                      description="When disabled, the email is skipped but the event remains recorded."
                      className="max-w-xl"
                    />
                  </ActionForm>
                </div>
              </details>
            </CardBody>
          </Card>
        ))}
        {templates.length === 0 ? (
          <Card>
            <CardBody>
              <p className="text-[12.5px] text-ink/55">
                No email templates in the database yet. Run the seed script to install the default set.
              </p>
            </CardBody>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
