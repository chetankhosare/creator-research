import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileForm, PasswordForm } from "@/components/profile/profile-forms";
import { ROLE_LABELS } from "@/lib/constants";

export const metadata: Metadata = { title: "Profile" };

export default async function AdminProfilePage() {
  const user = await requireRole(["ADMIN", "MODERATOR"]);
  const profile = user.profile;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title="My profile" description="Your editorial account details and password." />

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Profile details" />
          <CardBody>
            <ProfileForm
              values={{
                name: user.name,
                email: user.email,
                institution: profile?.institution ?? "",
                department: profile?.department ?? "",
                country: profile?.country ?? "",
                designation: profile?.designation ?? "",
                phone: profile?.phone ?? "",
                orcid: profile?.orcid ?? "",
                bio: profile?.bio ?? "",
              }}
            />
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Account" />
            <CardBody className="space-y-3 text-[12.5px]">
              <div className="flex items-center justify-between">
                <span className="text-ink/50">Role</span>
                <Badge tone="navy">{ROLE_LABELS[user.role]}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink/50">Email</span>
                <span className="text-navy-900">{user.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink/50">Member since</span>
                <span className="text-navy-900">{formatDate(user.createdAt)}</span>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Change password" />
            <CardBody>
              <PasswordForm />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
