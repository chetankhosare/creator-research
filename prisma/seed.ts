import "dotenv/config";

import fs from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import { DEFAULT_EMAIL_TEMPLATES } from "../src/lib/email-templates";

const prisma = new PrismaClient();
const YEAR = new Date().getFullYear();
const STORAGE = process.env.STORAGE_DIR || path.join(process.cwd(), "storage");

const SAMPLE_NOTE = "SAMPLE DATA — DEMONSTRATION ONLY";

async function hash(password: string) {
  return bcrypt.hash(password, 11);
}

async function watermark(buffer: Uint8Array) {
  const doc = await PDFDocument.load(buffer);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  for (const page of doc.getPages()) {
    page.drawText(SAMPLE_NOTE, {
      x: 90,
      y: page.getHeight() / 2,
      size: 30,
      font,
      color: rgb(0.75, 0.78, 0.82),
      opacity: 0.35,
      rotate: degrees(30),
    });
  }
  return Buffer.from(await doc.save());
}

async function sampleManuscript(title: string, authors: string, abstract: string) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const serif = await doc.embedFont(StandardFonts.TimesRoman);
  const bold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const sans = await doc.embedFont(StandardFonts.Helvetica);

  let y = 760;
  page.drawText("SAMPLE MANUSCRIPT", {
    x: 60,
    y,
    size: 8,
    font: sans,
    color: rgb(0.5, 0.55, 0.6),
  });
  y -= 40;
  for (const line of wrap(bold, title, 20, 470)) {
    page.drawText(line, { x: 60, y, size: 20, font: bold, color: rgb(0.06, 0.13, 0.22) });
    y -= 26;
  }
  y -= 8;
  page.drawText(authors, { x: 60, y, size: 10, font: serif, color: rgb(0.25, 0.3, 0.35) });
  y -= 40;
  page.drawText("ABSTRACT", { x: 60, y, size: 9, font: bold, color: rgb(0.12, 0.4, 0.66) });
  y -= 20;
  for (const line of wrap(serif, abstract, 11, 470)) {
    if (y < 90) break;
    page.drawText(line, { x: 60, y, size: 11, font: serif, color: rgb(0.1, 0.14, 0.19) });
    y -= 16;
  }
  y -= 20;
  page.drawText(
    "This document is seeded sample data for demonstration purposes. It contains no real research findings.",
    { x: 60, y: Math.max(y, 70), size: 8, font: sans, color: rgb(0.55, 0.58, 0.62) },
  );
  return Buffer.from(await doc.save());
}

function wrap(font: ReturnType<typeof PDFDocument.prototype.embedFont> extends never ? never : any, text: string, size: number, width: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(test, size) <= width) line = test;
    else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const CATEGORIES = [
  ["Computer Science & Engineering", "Algorithms, systems, artificial intelligence, software and data engineering."],
  ["Life Sciences & Biotechnology", "Molecular biology, genetics, microbiology, ecology and applied biosciences."],
  ["Physical Sciences & Mathematics", "Physics, chemistry, mathematics and interdisciplinary physical sciences."],
  ["Social Sciences & Humanities", "Sociology, psychology, political science, history, language and culture."],
  ["Management & Economics", "Business administration, finance, economics, marketing and public policy."],
  ["Medicine & Health Sciences", "Clinical research, public health, nursing, pharmacy and health systems."],
  ["Environmental & Earth Sciences", "Climate, sustainability, earth systems, energy and environmental policy."],
  ["Education & Pedagogy", "Teaching practice, curriculum design, assessment and learning sciences."],
];

const SETTINGS: Record<string, string> = {
  "site.name": "Creator Research",
  "site.tagline": "Advancing Knowledge Through Research.",
  "contact.email": "editorial@creatorresearch.org",
  "contact.phone": "+91 00000 00000",
  "contact.address": "Creator Research Editorial Office, Research Park, India",
  "contact.hours": "Monday to Friday, 09:00 – 17:00 (IST)",
  "submissions.maxUploadMb": process.env.MAX_UPLOAD_MB || "15",
  "submissions.reviewDays": "14",
  "payments.enabled": "false",
  "payments.currency": "INR",
  "library.intro":
    "The Creator Research digital library brings together peer-reviewed research across disciplines. Every published paper has completed editorial review and has been issued a permanent Creator Research registration ID.",
};

async function main() {
  console.log("Seeding Creator Research…");

  // --- Moderator (authorized provisioning only) ---------------------------
  const moderatorEmail = (process.env.MODERATOR_EMAIL || "").toLowerCase().trim();
  let moderator = moderatorEmail
    ? await prisma.user.findUnique({ where: { email: moderatorEmail } })
    : null;

  if (!moderator && moderatorEmail && process.env.MODERATOR_PASSWORD) {
    moderator = await prisma.user.create({
      data: {
        email: moderatorEmail,
        name: process.env.MODERATOR_NAME || "Creator Research Moderator",
        passwordHash: await hash(process.env.MODERATOR_PASSWORD),
        role: "MODERATOR",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
        profile: { create: { designation: "Moderator" } },
      },
    });
    console.log(`  moderator created: ${moderator.email}`);
  } else if (moderator) {
    console.log(`  moderator already exists: ${moderator.email}`);
  } else {
    console.warn("  MODERATOR_EMAIL / MODERATOR_PASSWORD not set — no moderator created");
  }

  // --- Demonstration accounts --------------------------------------------
  const admin = await prisma.user.upsert({
    where: { email: "admin@creatorresearch.org" },
    update: {},
    create: {
      email: "admin@creatorresearch.org",
      name: "Aisha Rahman",
      passwordHash: await hash("Admin!Creator2026"),
      role: "ADMIN",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
      profile: {
        create: {
          institution: "Creator Research Editorial Office",
          designation: "Managing Editor",
          country: "India",
        },
      },
    },
  });

  const researcher = await prisma.user.upsert({
    where: { email: "researcher@creatorresearch.org" },
    update: {},
    create: {
      email: "researcher@creatorresearch.org",
      name: "Dr. Meera Nair",
      passwordHash: await hash("Research!Creator2026"),
      role: "RESEARCHER",
      status: "ACTIVE",
      emailVerifiedAt: new Date(),
      profile: {
        create: {
          institution: "National Institute of Advanced Studies",
          department: "Computational Sciences",
          designation: "Assistant Professor",
          country: "India",
          bio: "Researcher working on data-informed learning systems and applied machine learning.",
        },
      },
    },
  });

  // --- Categories ---------------------------------------------------------
  const categories: Record<string, string> = {};
  for (let index = 0; index < CATEGORIES.length; index += 1) {
    const [name, description] = CATEGORIES[index]!;
    const category = await prisma.researchCategory.upsert({
      where: { name },
      update: { description, sortOrder: index },
      create: {
        name,
        description,
        slug: name.toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-"),
        sortOrder: index,
      },
    });
    categories[name] = category.id;
  }

  // --- Settings, templates -------------------------------------------------
  for (const [key, value] of Object.entries(SETTINGS)) {
    await prisma.websiteSetting.upsert({
      where: { key },
      create: { key, value },
      update: {},
    });
  }

  for (const template of DEFAULT_EMAIL_TEMPLATES) {
    await prisma.emailTemplate.upsert({
      where: { key: template.key },
      create: template,
      update: {},
    });
  }

  const templateCount = await prisma.publicationTemplate.count();
  if (templateCount === 0) {
    await prisma.publicationTemplate.create({
      data: {
        name: "Creator Research Academic Standard",
        isActive: true,
        headerText: "Creator Research · Research Publication",
        footerText: "Creator Research · Digital Research Library",
        primaryColor: "#0b2038",
        accentColor: "#1f65a8",
        fontFamily: "Times",
        config: { pageSize: "A4", coverPage: true, runningHeaders: true },
      },
    });
  }

  // --- Volume & issues ----------------------------------------------------
  const volume = await prisma.publicationVolume.upsert({
    where: { year_number: { year: YEAR, number: 1 } },
    update: {},
    create: { year: YEAR, number: 1, title: `Volume ${1} — ${YEAR}` },
  });
  const issue1 = await prisma.publicationIssue.upsert({
    where: { volumeId_number: { volumeId: volume.id, number: 1 } },
    update: {},
    create: { volumeId: volume.id, number: 1, title: "Issue 1", publishedAt: new Date() },
  });
  await prisma.publicationIssue.upsert({
    where: { volumeId_number: { volumeId: volume.id, number: 2 } },
    update: {},
    create: { volumeId: volume.id, number: 2, title: "Issue 2" },
  });

  // --- Sample publications (clearly flagged as sample data) ---------------
  const template = await prisma.publicationTemplate.findFirst({ where: { isActive: true } });

  const samples = [
    {
      paperId: `CR-${YEAR}-000001`,
      title: "Adaptive Learning Pathways in Higher Education: A Data-Informed Framework",
      abstract:
        "This sample study examines how adaptive learning pathways can be designed from routine assessment data in undergraduate programmes. It proposes a framework that combines diagnostic assessment, learner modelling and instructional sequencing, and discusses the governance questions that arise when institutions act on predictive signals. The findings are illustrative and intended to demonstrate the Creator Research publication layout.",
      keywords: ["adaptive learning", "higher education", "learner modelling", "assessment"],
      category: "Education & Pedagogy",
      subject: "Learning Sciences",
      authors: [
        { fullName: "Dr. Meera Nair", email: "meera.nair@example.edu", institution: "National Institute of Advanced Studies", department: "Computational Sciences", country: "India", isCorresponding: true, designation: "Assistant Professor" },
        { fullName: "Rahul Menon", email: "rahul.menon@example.edu", institution: "National Institute of Advanced Studies", department: "Education Research", country: "India", isCorresponding: false, designation: "Research Scholar" },
      ],
      publishedAt: new Date(Date.UTC(YEAR, 0, 18)),
    },
    {
      paperId: `CR-${YEAR}-000002`,
      title: "Urban Air Quality Monitoring Using Low-Cost Sensor Networks",
      abstract:
        "This sample paper describes a calibration-aware approach to deploying low-cost air quality sensors in dense urban environments. It discusses sensor drift, reference station co-location and the interpretation of indicative particulate measurements for public communication. Figures from the original manuscript are preserved in the demonstration file.",
      keywords: ["air quality", "sensor networks", "environmental monitoring", "calibration"],
      category: "Environmental & Earth Sciences",
      subject: "Environmental Monitoring",
      authors: [
        { fullName: "Dr. Sanjay Iyer", email: "sanjay.iyer@example.edu", institution: "Centre for Urban Systems", department: "Environmental Engineering", country: "India", isCorresponding: true, designation: "Associate Professor" },
        { fullName: "Lena Fischer", email: "lena.fischer@example.edu", institution: "Institute of Applied Ecology", department: "Atmospheric Science", country: "Germany", isCorresponding: false, designation: "Postdoctoral Researcher" },
      ],
      publishedAt: new Date(Date.UTC(YEAR, 1, 6)),
    },
    {
      paperId: `CR-${YEAR}-000003`,
      title: "Behavioural Determinants of Digital Payment Adoption Among Small Retailers",
      abstract:
        "Drawing on a survey of small retail businesses, this sample article explores how trust, perceived effort and peer influence relate to the adoption of digital payment instruments. The demonstration manuscript outlines the instrument design and analysis approach; all values are illustrative sample data.",
      keywords: ["digital payments", "small business", "technology adoption", "trust"],
      category: "Management & Economics",
      subject: "Technology Adoption",
      authors: [
        { fullName: "Dr. Ananya Bose", email: "ananya.bose@example.edu", institution: "School of Management Studies", department: "Finance", country: "India", isCorresponding: true, designation: "Professor" },
        { fullName: "Thomas Weller", email: "thomas.weller@example.edu", institution: "Institute for Economic Research", department: "Behavioural Economics", country: "United Kingdom", isCorresponding: false, designation: "Lecturer" },
      ],
      publishedAt: new Date(Date.UTC(YEAR, 2, 12)),
    },
  ];

  const { buildPublicationPdf } = await import("../src/lib/pdf");

  for (const sample of samples) {
    const existing = await prisma.researchPaper.findUnique({ where: { paperId: sample.paperId } });
    if (existing) continue;

    const paper = await prisma.researchPaper.create({
      data: {
        paperId: sample.paperId,
        researcherId: researcher.id,
        title: sample.title,
        abstract: sample.abstract,
        keywords: sample.keywords,
        categoryId: categories[sample.category]!,
        subject: sample.subject,
        researchType: "Original Research",
        language: "English",
        status: "PUBLISHED",
        isSampleData: true,
        submittedAt: new Date(sample.publishedAt.getTime() - 45 * 86400000),
        decisionAt: new Date(sample.publishedAt.getTime() - 20 * 86400000),
        publishedAt: sample.publishedAt,
        authors: {
          create: sample.authors.map((author, index) => ({
            fullName: author.fullName,
            email: author.email,
            institution: author.institution,
            department: author.department,
            country: author.country,
            designation: author.designation,
            isCorresponding: author.isCorresponding,
            orderIndex: index,
          })),
        },
      },
    });

    const manuscriptBuffer = await sampleManuscript(
      sample.title,
      sample.authors.map((a) => a.fullName).join(", "),
      sample.abstract,
    );
    await fs.mkdir(path.join(STORAGE, "manuscripts"), { recursive: true });
    const manuscriptName = `sample-${sample.paperId}-manuscript.pdf`;
    await fs.writeFile(path.join(STORAGE, "manuscripts", manuscriptName), manuscriptBuffer);

    const manuscriptFile = await prisma.paperFile.create({
      data: {
        paperId: paper.id,
        kind: "MANUSCRIPT",
        version: 1,
        originalName: `${sample.paperId}-manuscript.pdf`,
        storedName: manuscriptName,
        mimeType: "application/pdf",
        sizeBytes: manuscriptBuffer.byteLength,
        uploadedById: researcher.id,
      },
    });
    await prisma.paperVersion.create({
      data: { paperId: paper.id, version: 1, fileId: manuscriptFile.id, note: "Sample manuscript", createdById: researcher.id },
    });

    const publicationBuffer = await watermark(
      await buildPublicationPdf({
        paper: {
          paperId: sample.paperId,
          title: sample.title,
          abstract: sample.abstract,
          keywords: sample.keywords,
          subject: sample.subject,
          researchType: "Original Research",
          categoryName: sample.category,
          authors: sample.authors.map((author) => ({
            fullName: author.fullName,
            email: author.email,
            institution: author.institution,
            department: author.department,
            country: author.country,
            isCorresponding: author.isCorresponding,
          })),
        },
        publication: {
          date: sample.publishedAt,
          volumeNumber: volume.number,
          volumeYear: volume.year,
          issueNumber: 1,
          pageStart: null,
          pageEnd: null,
        },
        template: template
          ? {
              headerText: template.headerText,
              footerText: template.footerText,
              primaryColor: template.primaryColor,
              accentColor: template.accentColor,
            }
          : null,
        original: { buffer: manuscriptBuffer, mimeType: "application/pdf" },
      }),
    );

    await fs.mkdir(path.join(STORAGE, "publications"), { recursive: true });
    const publicationName = `sample-${sample.paperId}-publication.pdf`;
    await fs.writeFile(path.join(STORAGE, "publications", publicationName), publicationBuffer);

    const publicationFile = await prisma.paperFile.create({
      data: {
        paperId: paper.id,
        kind: "PUBLICATION",
        version: 1,
        originalName: `${sample.paperId}-publication.pdf`,
        storedName: publicationName,
        mimeType: "application/pdf",
        sizeBytes: publicationBuffer.byteLength,
        uploadedById: moderator?.id ?? admin.id,
      },
    });

    await prisma.publication.create({
      data: {
        paperId: paper.id,
        volumeId: volume.id,
        issueId: issue1.id,
        publicationDate: sample.publishedAt,
        pdfFileId: publicationFile.id,
        publishedById: admin.id,
      },
    });

    await prisma.paperStatusHistory.createMany({
      data: [
        { paperId: paper.id, toStatus: "SUBMITTED", changedById: researcher.id, note: "Sample data seeded", createdAt: new Date(sample.publishedAt.getTime() - 45 * 86400000) },
        { paperId: paper.id, toStatus: "UNDER_REVIEW", changedById: admin.id, note: "Sample data seeded", createdAt: new Date(sample.publishedAt.getTime() - 35 * 86400000) },
        { paperId: paper.id, toStatus: "APPROVED", changedById: admin.id, note: "Sample data seeded", createdAt: new Date(sample.publishedAt.getTime() - 20 * 86400000) },
        { paperId: paper.id, toStatus: "PUBLISHED", changedById: admin.id, note: "Sample data seeded" },
      ],
    });

    console.log(`  sample publication seeded: ${sample.paperId}`);
  }

  // One sample submission waiting for editorial review
  const pendingId = `CR-${YEAR}-000004`;
  const existingPending = await prisma.researchPaper.findUnique({ where: { paperId: pendingId } });
  if (!existingPending) {
    const title = "Explainable Feature Selection for Clinical Risk Prediction";
    const abstract =
      "This demonstration submission explores interpretable feature selection for clinical risk models, comparing stability and transparency across selection strategies. It is seeded sample data used to illustrate the editorial review workflow and contains no real patient information or findings.";
    const paper = await prisma.researchPaper.create({
      data: {
        paperId: pendingId,
        researcherId: researcher.id,
        title,
        abstract,
        keywords: ["explainability", "feature selection", "clinical risk", "model transparency"],
        categoryId: categories["Medicine & Health Sciences"]!,
        subject: "Health Informatics",
        researchType: "Original Research",
        language: "English",
        status: "SUBMITTED",
        isSampleData: true,
        submittedAt: new Date(),
        authors: {
          create: [
            { fullName: "Dr. Meera Nair", email: "researcher@creatorresearch.org", institution: "National Institute of Advanced Studies", department: "Computational Sciences", country: "India", isCorresponding: true, designation: "Assistant Professor", orderIndex: 0 },
            { fullName: "Dr. Kavya Prasad", email: "kavya.prasad@example.edu", institution: "Metro Health Institute", department: "Clinical Informatics", country: "India", isCorresponding: false, designation: "Consultant", orderIndex: 1 },
          ],
        },
      },
    });
    const buffer = await sampleManuscript(title, "Dr. Meera Nair, Dr. Kavya Prasad", abstract);
    await fs.mkdir(path.join(STORAGE, "manuscripts"), { recursive: true });
    const storedName = `sample-${pendingId}-manuscript.pdf`;
    await fs.writeFile(path.join(STORAGE, "manuscripts", storedName), buffer);
    const file = await prisma.paperFile.create({
      data: {
        paperId: paper.id,
        kind: "MANUSCRIPT",
        version: 1,
        originalName: `${pendingId}-manuscript.pdf`,
        storedName,
        mimeType: "application/pdf",
        sizeBytes: buffer.byteLength,
        uploadedById: researcher.id,
      },
    });
    await prisma.paperVersion.create({
      data: { paperId: paper.id, version: 1, fileId: file.id, note: "Initial submission", createdById: researcher.id },
    });
    await prisma.paperStatusHistory.create({
      data: { paperId: paper.id, toStatus: "SUBMITTED", changedById: researcher.id, note: "Sample data seeded" },
    });
    console.log(`  sample pending submission seeded: ${pendingId}`);
  }

  // Keep registration IDs ahead of seeded samples
  await prisma.paperIdCounter.upsert({
    where: { year: YEAR },
    create: { year: YEAR, lastValue: 10 },
    update: { lastValue: { increment: 0 } },
  });
  const counter = await prisma.paperIdCounter.findUnique({ where: { year: YEAR } });
  if (counter && counter.lastValue < 10) {
    await prisma.paperIdCounter.update({ where: { year: YEAR }, data: { lastValue: 10 } });
  }

  console.log("Seed complete.");
  console.log("Demo accounts (change immediately outside development):");
  console.log("  Moderator:", moderatorEmail || "(not created)");
  console.log("  Admin:     admin@creatorresearch.org / Admin!Creator2026");
  console.log("  Researcher: researcher@creatorresearch.org / Research!Creator2026");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
