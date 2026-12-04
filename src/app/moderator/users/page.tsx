import type { Metadata } from "next";
import Link from "next/link";
import { Search, UserCheck, UserX, UsersRound } from "lucide-react";
import type { Role, UserStatus } from "@prisma/client";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, truncate } from "@/lib/utils";
import { PageHeader, EmptyState } from "@/components/ui/feedback";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/form";
import { TableWrap, Td, Th, Tr } from "@/components/ui/table";
import { setUserStatusAction } from "@/lib/actions/moderator";
import { ROLE_LABELS } from "@/lib/constants";

export const metadata: Metadata = { title: "User Management" };

const ROLES: Role[] = ["RESEARCHER", "ADMIN"];
const STATUSES: UserStatus[] = ["ACTIVE", "PENDING_VERIFICATION", "SUSPENDED", "DEACTIVATED"];

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const moderator = await requireModerator();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  const roleParam = typeof params.role === "string" ? params.role : "";
  const statusParam = typeof params.status === "string" ? params.status : "";
  const role = ROLES.includes(roleParam as Role) ? (roleParam as Role) : undefined;
  const status = STATUSES.includes(statusParam as UserStatus) ? (statusParam as UserStatus) : undefined;

  const users = await prisma.user.findMany({
    where: {
      role: { not: "MODERATOR" },
      ...(role ? { role } : {}),
      ...(status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" as const } },
              { email: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      profile: { select: { institution: true, country: true } },
      _count: { select: { papers: true, reviews: true, adminApplications: true } },
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="User management"
        description="Every researcher and administrator account. Moderator accounts are never listed or editable here."
      />

      <form className="flex flex-wrap items-end gap-3 rounded-sm border border-line bg-white p-4" method="get">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="q" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/50">Search</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink/35" />
            <Input id="q" name="q" defaultValue={q} placeholder="Name or email" className="pl-9" />
          </div>
        </div>
        <div className="w-44">
          <label htmlFor="role" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/50">Role</label>
          <Select id="role" name="role" defaultValue={role ?? ""}>
            <option value="">All roles</option>
            {ROLES.map((item) => (
              <option key={item} value={item}>{ROLE_LABELS[item]}</option>
            ))}
          </Select>
        </div>
        <div className="w-48">
          <label htmlFor="status" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/50">Status</label>
          <Select id="status" name="status" defaultValue={status ?? ""}>
            <option value="">All statuses</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>{item.replace("_", " ")}</option>
            ))}
          </Select>
        </div>
        <button type="submit" className="inline-flex h-10 items-center rounded-sm border border-navy-300 px-4 text-sm font-medium text-navy-800 hover:bg-navy-50">
          Filter
        </button>
      </form>

      <div className="rounded-sm border border-line bg-white shadow-card">
        {users.length === 0 ? (
          <EmptyState icon={UsersRound} title="No users match this view" description="Adjust the filters to see more accounts." />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>User</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th>Institution</Th>
                <Th>Submissions</Th>
                <Th>Joined</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <Tr key={user.id}>
                  <Td>
                    <span className="block text-[12.5px] font-medium text-navy-900">
                      {user.name}
                      {user.id === moderator.id ? <span className="ml-1 text-[10px] text-ink/40">(you)</span> : null}
                    </span>
                    <span className="block text-[10.5px] text-ink/40">{user.email}</span>
                  </Td>
                  <Td>
                    <Badge tone={user.role === "ADMIN" ? "accent" : "navy"}>{ROLE_LABELS[user.role]}</Badge>
                  </Td>
                  <Td>
                    <Badge
                      tone={
                        user.status === "ACTIVE"
                          ? "success"
                          : user.status === "SUSPENDED"
                            ? "danger"
                            : user.status === "PENDING_VERIFICATION"
                              ? "warning"
                              : "neutral"
                      }
                    >
                      {user.status.replace("_", " ")}
                    </Badge>
                  </Td>
                  <Td className="max-w-[180px] text-[11.5px] text-ink/55">
                    {user.profile?.institution ? truncate(user.profile.institution, 40) : "—"}
                    <span className="block text-[10px] text-ink/35">{user.profile?.country ?? ""}</span>
                  </Td>
                  <Td className="text-[12px] text-ink/60">{user._count.papers}</Td>
                  <Td className="whitespace-nowrap text-[11.5px] text-ink/50">{formatDate(user.createdAt)}</Td>
                  <Td>
                    <div className="flex justify-end gap-2">
                      {user._count.adminApplications > 0 ? (
                        <Link
                          href="/moderator/applications"
                          className="text-[10.5px] font-medium text-accent hover:text-navy-900"
                        >
                          Applications
                        </Link>
                      ) : null}
                      {user.id !== moderator.id ? (
                        <form action={setUserStatusAction}>
                          <input type="hidden" name="userId" value={user.id} />
                          <input type="hidden" name="statusAction" value={user.status === "SUSPENDED" ? "activate" : "suspend"} />
                          <button
                            type="submit"
                            className={`inline-flex h-7 items-center gap-1 rounded-sm border px-2 text-[10.5px] font-medium ${
                              user.status === "SUSPENDED"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                : "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100"
                            }`}
                          >
                            {user.status === "SUSPENDED" ? <UserCheck className="h-3 w-3" /> : <UserX className="h-3 w-3" />}
                            {user.status === "SUSPENDED" ? "Reactivate" : "Suspend"}
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>
    </div>
  );
}
