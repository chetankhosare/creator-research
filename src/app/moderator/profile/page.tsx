import type { Metadata } from "next";
import { requireModerator } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileForm, PasswordForm } from "@/components/profile/profile-forms";

export const metadata: Metadata = { title: "Moderator Profile" };

export default async function ModeratorProfilePage() {
  const user = await requireModerator();
  const profile = user.profile;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Account" title="Moderator profile" description="Your super-administrator account details." />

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
                <Badge tone="accent">Moderator</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink/50">Email</span>
                <span className="text-navy-900">{user.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink/50">Member since</span>
                <span className="text-navy-900">{formatDate(user.createdAt)}</span>
              </div>
              <p className="border-t border-line pt-3 text-[11px] leading-5 text-ink/45">
                This account is the platform super administrator. It cannot be created through public
                registration.
              </p>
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
