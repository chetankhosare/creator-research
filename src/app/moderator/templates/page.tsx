import type { Metadata } from "next";
import { Palette } from "lucide-react";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ActionForm } from "@/components/ui/action-form";
import { CheckboxRow, Field, Input, Select } from "@/components/ui/form";
import { updatePublicationTemplateAction } from "@/lib/actions/moderator";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Publication Templates" };

export default async function TemplatesPage() {
  await requireModerator();

  const templates = await prisma.publicationTemplate.findMany({ orderBy: { createdAt: "asc" } });
  const active = templates.find((template) => template.isActive);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="Publication templates"
        description="The active template controls the cover, running header/footer, colours and certificate of every formatted publication."
        actions={active ? <Badge tone="success">Active: {active.name}</Badge> : <Badge tone="warning">No active template</Badge>}
      />

      <div className="space-y-5">
        {templates.map((template) => (
          <Card key={template.id}>
            <CardHeader
              eyebrow={`Updated ${formatDate(template.updatedAt)}`}
              title={
                <span className="flex items-center gap-2">
                  <Palette className="h-4 w-4 text-navy-500" /> {template.name}
                </span>
              }
              description="Changes apply to publications generated after saving. Already-published files are not regenerated."
              action={
                <div className="flex items-center gap-2">
                  <span className="h-5 w-5 rounded-sm border border-line" style={{ backgroundColor: template.primaryColor }} />
                  <span className="h-5 w-5 rounded-sm border border-line" style={{ backgroundColor: template.accentColor }} />
                  {template.isActive ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Inactive</Badge>}
                </div>
              }
            />
            <CardBody>
              <ActionForm action={updatePublicationTemplateAction} submitLabel="Save template">
                <input type="hidden" name="id" value={template.id} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Template name" htmlFor={`name-${template.id}`} required>
                    <Input id={`name-${template.id}`} name="name" defaultValue={template.name} maxLength={120} required />
                  </Field>
                  <Field label="Font family" htmlFor={`font-${template.id}`}>
                    <Select id={`font-${template.id}`} name="fontFamily" defaultValue={template.fontFamily}>
                      <option value="Times">Times (serif)</option>
                      <option value="Georgia">Georgia (serif)</option>
                      <option value="Helvetica">Helvetica (sans-serif)</option>
                    </Select>
                  </Field>
                  <Field label="Primary colour" htmlFor={`primary-${template.id}`} hint="Hex value used for the cover band and headings.">
                    <Input id={`primary-${template.id}`} name="primaryColor" type="color" defaultValue={template.primaryColor} className="h-10 w-full p-1" />
                  </Field>
                  <Field label="Accent colour" htmlFor={`accent-${template.id}`}>
                    <Input id={`accent-${template.id}`} name="accentColor" type="color" defaultValue={template.accentColor} className="h-10 w-full p-1" />
                  </Field>
                </div>
                <Field label="Running header text" htmlFor={`header-${template.id}`} hint="Printed at the top of each formatted page.">
                  <Input id={`header-${template.id}`} name="headerText" defaultValue={template.headerText} maxLength={200} />
                </Field>
                <Field label="Footer text" htmlFor={`footer-${template.id}`} hint="Printed at the foot of every page and on the certificate.">
                  <Input id={`footer-${template.id}`} name="footerText" defaultValue={template.footerText} maxLength={200} />
                </Field>
                <CheckboxRow
                  id={`active-${template.id}`}
                  name="isActive"
                  defaultChecked={template.isActive}
                  label="Use this as the active publication template"
                  description="Activating this template deactivates the others."
                  className="max-w-xl"
                />
              </ActionForm>
            </CardBody>
          </Card>
        ))}
        {templates.length === 0 ? (
          <Card>
            <CardBody>
              <p className="text-[12.5px] text-ink/55">
                No publication templates exist. Run the seed script to install the default Creator Research
                template, then edit it here.
              </p>
            </CardBody>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
