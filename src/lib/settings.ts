import "server-only";

import { cache } from "react";
import { prisma } from "./db";

export const DEFAULT_SETTINGS: Record<string, string> = {
  "site.name": "Creator Research",
  "site.shortName": "Creator Research",
  "site.tagline": "Advancing Knowledge Through Research.",
  "contact.email": "editorial@creatorresearch.org",
  "contact.phone": "+91 00000 00000",
  "contact.address": "Creator Research Editorial Office, Research Park, India",
  "contact.hours": "Monday to Friday, 09:00 – 17:00 (IST)",
  "contact.note": "For submission enquiries, please include your paper registration ID.",
  "moderator.notificationEmail": "",
  "submissions.maxUploadMb": process.env.MAX_UPLOAD_MB || "15",
  "submissions.reviewDays": "14",
  "library.intro":
    "The Creator Research digital library brings together peer-reviewed research across disciplines. Every published paper has completed editorial review and has been issued a permanent Creator Research registration ID.",
  "payments.enabled": "false",
  "payments.currency": "INR",
  "payments.instructions":
    "Publication fees are not collected in this release. Payment integration is provisioned but disabled by configuration.",
  "guidelines.html": `<h2>1. Scope of submissions</h2>
<p>Creator Research accepts original, unpublished research across academic disciplines. Manuscripts must not be under consideration by another journal or publication venue while under review here.</p>
<h2>2. Manuscript requirements</h2>
<ul>
<li>The manuscript must be submitted as a PDF or DOCX document.</li>
<li>Include a descriptive title, an abstract of 100–6,000 characters and 3–12 keywords.</li>
<li>Provide complete author details, including institution, department, country and designation.</li>
<li>Identify exactly one corresponding author who is responsible for communication.</li>
<li>Declare all funding sources and conflicts of interest in the manuscript.</li>
</ul>
<h2>3. Formatting requirements</h2>
<ul>
<li>Use a clear serif or sans-serif typeface at 11–12 pt with 1.15–1.5 line spacing.</li>
<li>Structure the manuscript with Introduction, Methodology, Results and Discussion, Conclusion and References.</li>
<li>Number figures and tables and refer to each in the text.</li>
<li>Use a consistent citation style and list every cited work in the references.</li>
</ul>
<h2>4. Originality and plagiarism</h2>
<p>Submitted work must be the original work of the authors. Plagiarism in any form, including unattributed reuse of text, data or figures, is grounds for immediate rejection. Authors must hold the rights to all submitted material.</p>
<h2>5. Research ethics</h2>
<p>Research involving human participants must state the approving ethics committee and informed consent arrangements. Research involving animals must state the applicable ethical approvals. Authors must report data accurately and disclose any conflicts of interest.</p>
<h2>6. Editorial review process</h2>
<p>Every submission is assessed by an editorial reviewer for scope, originality, methodological soundness and clarity. The reviewer records a decision of approval, rejection or a request for revision, with comments communicated to the corresponding author.</p>
<h2>7. Revisions</h2>
<p>Where revisions are requested, the corresponding author uploads a revised manuscript from the submission page. Previous versions are preserved. Revised manuscripts return to the review queue for a further editorial decision.</p>
<h2>8. Acceptance and rejection</h2>
<p>Acceptance is at the discretion of the editorial team. A rejection decision includes a reason. Approval confirms scholarly acceptance and moves the paper to publication preparation; it does not itself constitute publication.</p>
<h2>9. Publication</h2>
<p>Approved papers are formatted using the official Creator Research publication template. The formatted document is assigned to a volume and issue and published in the digital library, after which a publication certificate can be issued.</p>`,
  "guidelines.updated": "2026-01-01",
};

export const getSettings = cache(async () => {
  try {
    const rows = await prisma.websiteSetting.findMany();
    const values: Record<string, string> = { ...DEFAULT_SETTINGS };
    for (const row of rows) values[row.key] = row.value;
    return values;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
});

export async function getSetting(key: string, fallback = "") {
  const settings = await getSettings();
  return settings[key] ?? fallback;
}

export async function updateSettings(entries: Record<string, string>) {
  await prisma.$transaction(
    Object.entries(entries).map(([key, value]) =>
      prisma.websiteSetting.upsert({
        where: { key },
        create: { key, value },
        update: { value },
      }),
    ),
  );
}

export function maxUploadMb() {
  return Math.max(1, Number(process.env.MAX_UPLOAD_MB || 15));
}
