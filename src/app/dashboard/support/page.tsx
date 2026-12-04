import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Clock, Mail, MapPin, Phone } from "lucide-react";
import { requireActiveUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PageHeader } from "@/components/ui/feedback";
import { Card, CardBody, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = { title: "Help & Support" };

const FAQS = [
  {
    question: "How do I know my paper was received?",
    answer:
      "A confirmation email is sent immediately and the submission appears in My Submissions with the status Submitted. You can track every status change from the submission page.",
  },
  {
    question: "What happens when a revision is requested?",
    answer:
      "Your submission page shows the editorial instructions and a revised-manuscript upload form. Uploading a revision preserves all earlier versions and returns the paper to the review queue.",
  },
  {
    question: "Does approval mean my paper is published?",
    answer:
      "No. Approval confirms scholarly acceptance. The editorial team then formats the paper, assigns a volume and issue, and publishes it in the research library. Only then is a certificate issued.",
  },
  {
    question: "Can I change the authors after submission?",
    answer:
      "Author changes after submission must be requested from the editorial office. Include the registration ID and the proposed change in your message.",
  },
  {
    question: "How do I apply for administrator access?",
    answer:
      "Administrative access is not self-service. Submit an application, which is reviewed only by the moderator. Approval is required before any admin tools become available.",
  },
];

export default async function SupportPage() {
  const user = await requireActiveUser();
  const settings = await getSettings();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Researcher workspace"
        title="Help & support"
        description="Answers to common questions about submissions, review and publication."
      />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title="Frequently asked questions" />
          <CardBody className="p-0">
            <div className="divide-y divide-line">
              {FAQS.map((faq) => (
                <details key={faq.question} className="group px-5 py-4">
                  <summary className="cursor-pointer list-none text-[13px] font-medium text-navy-900 marker:hidden">
                    <span className="flex items-center justify-between gap-3">
                      {faq.question}
                      <span className="text-ink/30 transition-transform group-open:rotate-45">+</span>
                    </span>
                  </summary>
                  <p className="mt-2 text-[12.5px] leading-6 text-ink/60">{faq.answer}</p>
                </details>
              ))}
            </div>
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Contact the editorial office" />
            <CardBody className="space-y-3 text-[12.5px] text-ink/65">
              <p className="inline-flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-navy-400" /> {settings["contact.email"]}</p>
              <p className="inline-flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-navy-400" /> {settings["contact.phone"]}</p>
              <p className="inline-flex items-start gap-2"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-navy-400" /> {settings["contact.address"]}</p>
              <p className="inline-flex items-center gap-2"><Clock className="h-3.5 w-3.5 text-navy-400" /> {settings["contact.hours"]}</p>
              <p className="border-t border-line pt-3 text-[11.5px] leading-5 text-ink/45">{settings["contact.note"]}</p>
              <Link
                href="/contact"
                className="mt-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-sm bg-navy-900 px-3 text-xs font-medium text-white hover:bg-navy-800"
              >
                Send a message
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Useful reading" />
            <CardBody className="space-y-2 text-[12.5px]">
              <Link href="/guidelines" className="flex items-center gap-2 text-accent hover:text-navy-900">
                <BookOpen className="h-3.5 w-3.5" /> Publication guidelines
              </Link>
              <Link href="/submit-paper" className="flex items-center gap-2 text-accent hover:text-navy-900">
                <BookOpen className="h-3.5 w-3.5" /> Submission process
              </Link>
              <Link href="/publications" className="flex items-center gap-2 text-accent hover:text-navy-900">
                <BookOpen className="h-3.5 w-3.5" /> Research library
              </Link>
              <p className="pt-2 text-[11px] leading-5 text-ink/40">
                Signed in as {user.email}. Include your registration ID in any correspondence.
              </p>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
