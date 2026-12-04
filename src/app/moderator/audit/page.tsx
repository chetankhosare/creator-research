import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardCheck, Search } from "lucide-react";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { Input } from "@/components/ui/form";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { Pagination } from "@/components/ui/pagination";

export const metadata: Metadata = { title: "Audit Logs" };

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireModerator();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = 25;

  const where = q
    ? {
        OR: [
          { action: { contains: q, mode: "insensitive" as const } },
          { entityType: { contains: q, mode: "insensitive" as const } },
          { actor: { name: { contains: q, mode: "insensitive" as const } } },
          { actor: { email: { contains: q, mode: "insensitive" as const } } },
        ],
      }
    : {};

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { actor: { select: { name: true, email: true, role: true } } },
    }),
    prisma.auditLog.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="Audit logs"
        description="A permanent record of security-relevant and workflow actions across the platform."
      />

      <form className="flex flex-wrap items-end gap-3 rounded-sm border border-line bg-white p-4" method="get">
        <div className="min-w-[240px] flex-1">
          <label htmlFor="q" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/50">Search actions or actors</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink/35" />
            <Input id="q" name="q" defaultValue={q} placeholder="e.g. publication, application, email" className="pl-9" />
          </div>
        </div>
        <button type="submit" className="inline-flex h-10 items-center rounded-sm border border-navy-300 px-4 text-sm font-medium text-navy-800 hover:bg-navy-50">
          Search
        </button>
        {q ? <Link href="/moderator/audit" className="text-xs text-ink/50 hover:text-navy-900">Reset</Link> : null}
      </form>

      <div className="rounded-sm border border-line bg-white shadow-card">
        {logs.length === 0 ? (
          <EmptyState icon={ClipboardCheck} title="No audit entries" description="Actions performed in the platform are recorded here." />
        ) : (
          <>
            <TableWrap>
              <thead>
                <tr>
                  <Th>Time</Th>
                  <Th>Actor</Th>
                  <Th>Action</Th>
                  <Th>Entity</Th>
                  <Th>IP</Th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <Tr key={log.id}>
                    <Td className="whitespace-nowrap text-[11px] text-ink/50">{formatDateTime(log.createdAt)}</Td>
                    <Td className="text-[11.5px]">
                      {log.actor ? (
                        <>
                          <span className="block text-navy-900">{log.actor.name}</span>
                          <span className="block text-[10px] text-ink/40">{log.actor.role}</span>
                        </>
                      ) : (
                        <span className="text-ink/40">System</span>
                      )}
                    </Td>
                    <Td className="font-mono text-[11px] text-navy-800">{log.action}</Td>
                    <Td className="text-[11px] text-ink/55">
                      {log.entityType}
                      {log.entityId ? <span className="block max-w-[220px] truncate font-mono text-[9.5px] text-ink/35">{log.entityId}</span> : null}
                    </Td>
                    <Td className="text-[10.5px] text-ink/35">{log.ip ?? "—"}</Td>
                  </Tr>
                ))}
              </tbody>
            </TableWrap>
            <div className="border-t border-line px-4 py-3">
              <Pagination page={page} totalPages={totalPages} total={total} base={{ q }} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
