import type { Metadata } from "next";
import { Clock3, Mail, MapPin, Phone } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { ContactForm } from "@/components/site/contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact the Creator Research editorial office about submissions, editorial decisions or publication preparation.",
};

export default async function ContactPage() {
  const settings = await getSettings();

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
          <p className="eyebrow mb-4">Contact</p>
          <h1 className="max-w-2xl font-serif text-[36px] leading-[1.1] tracking-[-0.015em] text-navy-900 sm:text-[44px]">
            Talk to the Creator Research editorial office.
          </h1>
          <p className="mt-4 max-w-2xl text-[14px] leading-7 text-ink/60">
            We answer questions about submissions, editorial decisions, revisions and publication
            preparation. Include your paper registration ID when writing about a specific paper.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_360px] lg:gap-14">
          <div className="border border-line bg-white p-6 shadow-card sm:p-8">
            <h2 className="font-serif text-[24px] text-navy-900">Send a message</h2>
            <p className="mt-1.5 mb-6 text-[13px] leading-6 text-ink/55">
              Messages are recorded in our enquiry system and routed to the editorial team.
            </p>
            <ContactForm />
          </div>

          <aside className="space-y-6">
            <div className="border border-line bg-parchment/50 p-6">
              <h2 className="font-serif text-lg text-navy-900">Editorial office</h2>
              <ul className="mt-4 space-y-4 text-[13px] leading-6 text-ink/65">
                <li className="flex gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" />
                  <div>
                    <p className="text-2xs uppercase tracking-[0.12em] text-ink/40">Email</p>
                    <a
                      href={`mailto:${settings["contact.email"]}`}
                      className="text-navy-900 hover:text-accent"
                    >
                      {settings["contact.email"]}
                    </a>
                  </div>
                </li>
                <li className="flex gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" />
                  <div>
                    <p className="text-2xs uppercase tracking-[0.12em] text-ink/40">Telephone</p>
                    <p className="text-navy-900">{settings["contact.phone"]}</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" />
                  <div>
                    <p className="text-2xs uppercase tracking-[0.12em] text-ink/40">Office</p>
                    <p className="text-navy-900">{settings["contact.address"]}</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" />
                  <div>
                    <p className="text-2xs uppercase tracking-[0.12em] text-ink/40">Hours</p>
                    <p className="text-navy-900">{settings["contact.hours"]}</p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="border border-line bg-white p-6">
              <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink/40">
                Before you write
              </p>
              <p className="mt-2.5 text-[12.5px] leading-6 text-ink/60">
                {settings["contact.note"]}
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
