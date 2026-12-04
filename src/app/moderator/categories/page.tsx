import type { Metadata } from "next";
import { BookMarked, Power } from "lucide-react";
import { requireModerator } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ActionForm } from "@/components/ui/action-form";
import { CheckboxRow, Field, Input, Textarea } from "@/components/ui/form";
import { saveCategoryAction, toggleCategoryAction } from "@/lib/actions/moderator";

export const metadata: Metadata = { title: "Research Categories" };

export default async function CategoriesPage() {
  await requireModerator();

  const categories = await prisma.researchCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { papers: true } } },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Moderation workspace"
        title="Research categories"
        description="Categories are used across submission, the research library filters and public pages."
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_1.6fr]">
        <Card>
          <CardHeader title="Add a category" description="New categories are available to researchers immediately." />
          <CardBody>
            <ActionForm action={saveCategoryAction} submitLabel="Create category">
              <input type="hidden" name="id" value="" />
              <Field label="Category name" htmlFor="name" required>
                <Input id="name" name="name" maxLength={120} required placeholder="e.g. Environmental Science" />
              </Field>
              <Field label="Description" htmlFor="description" hint="Shown to researchers when choosing a category.">
                <Textarea id="description" name="description" rows={3} maxLength={500} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Sort order" htmlFor="sortOrder">
                  <Input id="sortOrder" name="sortOrder" type="number" min={0} max={999} defaultValue={categories.length} />
                </Field>
                <div className="flex items-end">
                  <CheckboxRow id="isActive" name="isActive" label="Active" className="w-full py-2" />
                </div>
              </div>
            </ActionForm>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Existing categories" description={`${categories.length} configured`} />
          <CardBody className="space-y-3">
            {categories.map((category) => (
              <div key={category.id} className="border border-line">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-parchment/40 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <BookMarked className="h-3.5 w-3.5 text-navy-400" />
                    <p className="text-[12.5px] font-medium text-navy-900">{category.name}</p>
                    <Badge tone={category.isActive ? "success" : "neutral"}>
                      {category.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <span className="text-[10px] text-ink/40">{category._count.papers} papers</span>
                  </div>
                  <form action={toggleCategoryAction}>
                    <input type="hidden" name="id" value={category.id} />
                    <button
                      type="submit"
                      className="inline-flex h-7 items-center gap-1 rounded-sm border border-line bg-white px-2 text-[10.5px] font-medium text-navy-800 hover:bg-parchment"
                    >
                      <Power className="h-3 w-3" /> {category.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </form>
                </div>
                <div className="px-4 py-3">
                  <details>
                    <summary className="cursor-pointer text-[11.5px] font-medium text-accent hover:text-navy-900">Edit</summary>
                    <div className="mt-3">
                      <ActionForm action={saveCategoryAction} submitLabel="Save category" submitSize="sm">
                        <input type="hidden" name="id" value={category.id} />
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Field label="Name" htmlFor={`name-${category.id}`} required>
                            <Input id={`name-${category.id}`} name="name" defaultValue={category.name} maxLength={120} required />
                          </Field>
                          <Field label="Sort order" htmlFor={`sort-${category.id}`}>
                            <Input id={`sort-${category.id}`} name="sortOrder" type="number" defaultValue={category.sortOrder} />
                          </Field>
                        </div>
                        <Field label="Description" htmlFor={`desc-${category.id}`}>
                          <Textarea id={`desc-${category.id}`} name="description" defaultValue={category.description ?? ""} rows={2} maxLength={500} />
                        </Field>
                        <CheckboxRow
                          id={`active-${category.id}`}
                          name="isActive"
                          label="Active"
                          defaultChecked={category.isActive}
                          className="max-w-xs py-2"
                        />
                      </ActionForm>
                    </div>
                  </details>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
