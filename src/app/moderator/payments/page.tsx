import type { Metadata } from "next";
import { CreditCard, ShieldAlert, Wallet } from "lucide-react";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatMoney, formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { ActionForm } from "@/components/ui/action-form";
import { CheckboxRow, Field, Input, Textarea } from "@/components/ui/form";
import { updatePaymentSettingsAction } from "@/lib/actions/moderator";
import { PAYMENT_STATUS_LABELS } from "@/lib/payments";

export const metadata: Metadata = { title: "Payment Settings" };

export default async function PaymentsPage() {
  await requireModerator();
  const settings = await getSettings();

  const transactions = await prisma.paymentTransaction.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      paper: { select: { paperId: true } },
      user: { select: { email: true } },
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="Payment settings"
        description="The payment architecture exists in the data model but collection is disabled in this release."
        actions={<Badge tone="warning">Payments disabled</Badge>}
      />

      <div className="rounded-sm border border-amber-200 bg-amber-50/70 px-4 py-3 text-[12px] leading-6 text-amber-900">
        <p className="inline-flex items-center gap-1.5 font-semibold">
          <ShieldAlert className="h-4 w-4" /> Architecture only
        </p>
        <p className="mt-1">
          No payment gateway is connected and no fee is collected. The <code className="font-mono text-[11px]">payment_transactions</code>{" "}
          table is provisioned so processing can be enabled later without changing the submission workflow.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <Card>
          <CardHeader title="Configuration" description="Payment collection cannot be enabled from this release." />
          <CardBody>
            <ActionForm action={updatePaymentSettingsAction} submitLabel="Save payment settings">
              <CheckboxRow
                id="enabled"
                name="enabled"
                label="Enable payment collection"
                description="Unavailable in this release. Saving with this option selected is rejected."
              />
              <Field label="Currency" htmlFor="currency">
                <Input id="currency" name="currency" defaultValue={settings["payments.currency"] || "INR"} maxLength={8} />
              </Field>
              <Field label="Instructions shown to researchers" htmlFor="instructions">
                <Textarea id="instructions" name="instructions" rows={4} defaultValue={settings["payments.instructions"]} maxLength={2000} />
              </Field>
            </ActionForm>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Transactions"
            description="Any recorded transactions would appear here. None are created while payments are disabled."
            action={<Wallet className="h-4 w-4 text-navy-400" />}
          />
          {transactions.length === 0 ? (
            <CardBody>
              <div className="flex flex-col items-center py-8 text-center">
                <CreditCard className="h-7 w-7 text-navy-300" />
                <p className="mt-3 font-serif text-[16px] text-navy-900">No transactions</p>
                <p className="mt-1 max-w-sm text-[12px] leading-6 text-ink/50">
                  Payment records will appear here once a gateway is integrated and collection is enabled.
                </p>
              </div>
            </CardBody>
          ) : (
            <TableWrap>
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>Paper</Th>
                  <Th>User</Th>
                  <Th>Amount</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => (
                  <Tr key={transaction.id}>
                    <Td className="whitespace-nowrap text-[11px] text-ink/50">{formatDateTime(transaction.createdAt)}</Td>
                    <Td className="font-mono text-[11px] text-ink/55">{transaction.paper?.paperId ?? "—"}</Td>
                    <Td className="text-[11.5px] text-ink/55">{transaction.user?.email ?? "—"}</Td>
                    <Td className="text-[11.5px] text-ink/65">{formatMoney(transaction.amount.toString(), transaction.currency)}</Td>
                    <Td><Badge tone="neutral">{PAYMENT_STATUS_LABELS[transaction.status]}</Badge></Td>
                  </Tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Card>
      </div>
    </div>
  );
}
