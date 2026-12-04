import type { Metadata } from "next";
import { BadgeCheck } from "lucide-react";
import { requireActiveUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileForm, PasswordForm } from "@/components/profile/profile-forms";
import { ROLE_LABELS } from "@/lib/constants";

export const metadata: Metadata = { title: "My Profile" };

export default async function ProfilePage() {
  const user = await requireActiveUser();
  const profile = user.profile;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="My profile"
        description="Keep your researcher details current. Author affiliations entered at submission are stored with each paper independently."
      />

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Profile details" description="These details are used across your dashboard and email correspondence." />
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
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink/50">Role</span>
                <Badge tone="navy">{ROLE_LABELS[user.role]}</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink/50">Email status</span>
                {user.emailVerifiedAt ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <BadgeCheck className="h-3.5 w-3.5" /> Verified
                  </span>
                ) : (
                  <span className="text-amber-700">Verification pending</span>
                )}
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink/50">Account created</span>
                <span className="text-navy-900">{formatDate(user.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink/50">Last signed in</span>
                <span className="text-navy-900">{formatDate(user.lastLoginAt)}</span>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Change password" description="Use a password you do not reuse elsewhere." />
            <CardBody>
              <PasswordForm />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
