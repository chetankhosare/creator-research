"use client";

import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Textarea } from "@/components/ui/form";
import { changePasswordAction, updateProfileAction } from "@/lib/actions/profile";

type ProfileValues = {
  name: string;
  email: string;
  institution: string;
  department: string;
  country: string;
  designation: string;
  phone: string;
  orcid: string;
  bio: string;
};

export function ProfileForm({ values }: { values: ProfileValues }) {
  return (
    <ActionForm action={updateProfileAction} submitLabel="Save profile">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="name" required>
          <Input id="name" name="name" defaultValue={values.name} required maxLength={120} />
        </Field>
        <Field label="Email address (read only)" htmlFor="email">
          <Input id="email" name="email" defaultValue={values.email} readOnly disabled />
        </Field>
        <Field label="Institution" htmlFor="institution">
          <Input id="institution" name="institution" defaultValue={values.institution} maxLength={160} />
        </Field>
        <Field label="Department" htmlFor="department">
          <Input id="department" name="department" defaultValue={values.department} maxLength={160} />
        </Field>
        <Field label="Designation" htmlFor="designation">
          <Input id="designation" name="designation" defaultValue={values.designation} maxLength={120} />
        </Field>
        <Field label="Country" htmlFor="country">
          <Input id="country" name="country" defaultValue={values.country} maxLength={80} />
        </Field>
        <Field label="Phone" htmlFor="phone">
          <Input id="phone" name="phone" defaultValue={values.phone} maxLength={40} />
        </Field>
        <Field label="ORCID iD" htmlFor="orcid" hint="Format: 0000-0002-1825-0097">
          <Input id="orcid" name="orcid" defaultValue={values.orcid} maxLength={19} />
        </Field>
      </div>
      <Field label="Research bio" htmlFor="bio" hint="A short summary shown to editors (optional).">
        <Textarea id="bio" name="bio" defaultValue={values.bio} rows={4} maxLength={1000} />
      </Field>
    </ActionForm>
  );
}

export function PasswordForm() {
  return (
    <ActionForm action={changePasswordAction} submitLabel="Change password" pendingLabel="Updating…" submitVariant="secondary">
      <Field label="Current password" htmlFor="currentPassword" required>
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New password" htmlFor="newPassword" required hint="At least 8 characters with upper, lower and numeric characters.">
          <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
        <Field label="Confirm new password" htmlFor="confirmPassword" required>
          <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
      </div>
    </ActionForm>
  );
}
