# Creator Research

A complete research-paper submission, editorial review and digital-publication platform, built with Next.js, PostgreSQL and Prisma.

Creator Research provides a public research journal website, three role-based workspaces, a five-step submission workflow with drafts and version retention, a moderator-controlled administrative-access application process, branded publication generation with certificates, and a logged email system.

---

## 1. What is included

### Public website
- **Home** — hero, live journal statistics, publication process, research areas, featured publications, guidelines summary, editorial standards, calls to action and contact details.
- **About** — journal description, editorial model, roles, review principles.
- **Submit Paper** — submission requirements, workflow and declarations, linking into the researcher workspace.
- **Research Publications** — searchable and filterable library (title/author/keyword, category, year, volume, issue, sort), pagination, published-only.
- **Publication detail** — full metadata, author affiliations, abstract, keywords, generated citation with copy action, formatted PDF download.
- **Guidelines** — moderator-editable HTML guidelines.
- **Contact** — validated contact form stored in the database; the moderator can reply by email.
- **Admin application information** — explains administrative access and routes to registration.

### Registration, authentication and access
- Researcher registration and login with bcrypt password hashing and database-backed sessions (`cr_session` cookie; only a SHA-256 token hash is stored server-side).
- Email verification, resend verification, password reset, session revocation on suspension.
- Exactly three roles: `RESEARCHER`, `ADMIN`, `MODERATOR`. Role checks run on the server for every dashboard, action and file request.
- **Administrative access is application-based**: an applicant registers as a researcher with an admin-access application. Approval by the moderator is the only way to become an administrator. Applicants never receive admin permissions while pending.
- The moderator account cannot be created by public registration. It is provisioned through a protected one-time `/setup` page or the `create-moderator` script.

### Researcher workspace
- Overview with live counts, recent submissions, notifications and saved drafts.
- Five-step submission wizard: paper information → authors → manuscript upload → declarations → review and submit.
- Draft save/resume, server-generated registration IDs (`CR-2026-000001`), PDF/DOCX magic-byte validation, private storage.
- Submission detail with status timeline, reviewer feedback, preserved file versions, revision upload and publication downloads.
- Published papers, notifications, profile/password, help and support.

### Administrator (editorial) workspace
- Overview, pending/under-review/revision/approved/rejected views, search and pagination.
- Full manuscript review screen: metadata, authors, all versions, review history, start-review action, decision recording (approve, reject, request revision, internal comment).
- Decision emails and in-app notifications to the researcher; workflow history and audit entries.
- Publication queue with watermark preview, formatted PDF generation, volume/issue assignment and publishing.
- Published research, contact messages (read-only plus mark read), profile.

### Moderator (super admin) workspace
- Overview of applications, users, workflow and audit activity.
- Admin access applications: list, filters and a detail screen with approve / reject / request-information / under-review decisions. Approval is transactional, notifies the applicant, and cannot create or alter moderator accounts.
- User management (search, role/status filters, suspend/reactivate) and admin management (revoke admin access).
- All submissions and review management.
- Publication management, published research, volumes and issues (create volumes, add issues, close issues).
- Publication template editor (cover branding, header/footer, colours, activation), branded email-template editor, research categories, guidelines editor.
- Contact messages with email replies, payment settings (disabled architecture), website settings, audit logs, profile.

---

## 2. Technology

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router, Server Actions) |
| Language | TypeScript |
| UI | Tailwind CSS, Lucide icons, custom component library |
| Database | PostgreSQL |
| ORM | Prisma 6 |
| Auth | Custom DB sessions, bcryptjs, HTTP-only cookie |
| Files | Private filesystem storage served through permission-checked routes |
| PDF | `pdf-lib` (branded cover, typeset DOCX content, preserved PDF pages, certificate) |
| DOCX | `mammoth` text extraction |
| Email | Nodemailer SMTP or Resend HTTP API; every attempt logged |
| Validation | Zod schemas on every mutating action |

---

## 3. Requirements

- Node.js 20+
- PostgreSQL 14+ (a Docker command is provided below)
- npm

---

## 4. Quick start

```bash
# 1. Install dependencies
npm install

# 2. Start PostgreSQL (Docker example — any PostgreSQL instance works)
docker run --name creator-research-db \
  -e POSTGRES_USER=creator \
  -e POSTGRES_PASSWORD=creator_dev_pw \
  -e POSTGRES_DB=creator_research \
  -p 5433:5432 -d postgres:16

# 3. Create your environment file
cp .env.example .env
#    then set DATABASE_URL, APP_URL, MODERATOR_* and (optionally) email settings

# 4. Create the schema and seed the starter data
npm run db:migrate
npm run db:seed

# 5. Start the app
npm run dev
```

Open <http://localhost:3000>.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string. |
| `APP_URL` | Absolute base URL used in emails and links. |
| `MODERATOR_NAME`, `MODERATOR_EMAIL`, `MODERATOR_PASSWORD` | Initial moderator created by the script/seed. |
| `MODERATOR_SETUP_TOKEN` | Required token for the one-time `/setup` page. |
| `STORAGE_DIR` | Private storage root (must not be inside `public/`). Defaults to `./storage`. |
| `MAX_UPLOAD_MB` | Default maximum upload size (also configurable in website settings). |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_SECURE` | SMTP delivery. Used whenever `SMTP_HOST` is non-empty. |
| `RESEND_API_KEY` | Resend API key (`re_…`). Used automatically when SMTP is not configured. |
| `EMAIL_FROM` | Sender identity for transactional email. Must be a sender verified in Resend. |
| `PAYMENTS_ENABLED`, `PAYMENT_*` | Reserved; collection is disabled in this release. |

Transport selection is automatic: a non-empty `SMTP_HOST` uses SMTP, otherwise a non-empty `RESEND_API_KEY` uses the Resend SDK. Only when neither is configured are emails **not** sent: each attempt is logged in `email_logs` with status `SKIPPED`, and development builds surface verification/reset links in the UI so the flows remain testable. Environment values are read at server start, so restart after changing them. No secrets are ever logged.

Email statuses distinguish outcomes: `ACCEPTED` (Resend queued the message and returned a message id), `SENT` (the SMTP server accepted it), `FAILED` (the provider rejected it — the reason is stored in `email_logs.error`) and `SKIPPED` (no transport, disabled template or duplicate). Acceptance is not proof of inbox delivery; confirm delivered/bounced status in the Resend dashboard.

### Initial moderator

Choose one:

```bash
# Protected one-time setup page (works only while no moderator exists)
# Visit: http://localhost:3000/setup?token=$MODERATOR_SETUP_TOKEN

# Or create/repair the moderator from the command line
npm run create-moderator
```

---

## 5. Roles and access model

| Role | Can do | Cannot do |
| --- | --- | --- |
| Researcher | Submit, revise, track and download their own papers; manage their profile. | Access other researchers' files, editorial tools or admin applications. |
| Administrator | Review submissions, record decisions, prepare and publish approved papers, read contact messages. | View or approve admin applications, change roles, suspend users, edit platform settings, access the moderator workspace. |
| Moderator | Everything: applications, users, admins, catalogue, templates, settings, audit. | Register publicly or be created by another account. Moderators cannot be suspended/edited through user management. |

Administrative-access applications are visible only in the moderator workspace. Approval runs in a transaction and sets the applicant's role to `ADMIN`; a second approval attempt is rejected. Approval is blocked until the applicant has verified their email address.

---

## 6. Submission and review workflow

```
DRAFT → SUBMITTED → UNDER_REVIEW → REVISION_REQUESTED → RESUBMITTED → APPROVED / REJECTED
                                                                  ↓
                                                     READY_FOR_PUBLICATION → PUBLISHED
```

- The registration ID is allocated server-side inside the submission transaction (`CR-<year>-<sequence>`), never supplied by the browser.
- Every upload is validated by extension **and** file signature, size-limited and stored privately with a SHA-256 hash.
- Each revision creates a new version; earlier manuscripts are never overwritten.
- `APPROVED` confirms editorial acceptance only. A publication record is created only when a moderator/administrator publishes the paper into a volume and issue.
- Publication generates a final branded PDF (watermarked preview available before publishing) and a landscape publication certificate.
- The original submitted manuscript is preserved unchanged alongside generated publication files.
- Status changes, reviews, files and decisions are recorded with timestamps and the acting user.

---

## 7. Publication documents

- A4 branded cover with journal identity, registration ID, title, authors with affiliation superscripts, abstract, keywords and volume/issue metadata.
- PDF manuscripts keep their original pages; a title cover, running header and footer with page numbers are added without altering the manuscript content.
- DOCX manuscripts are typeset into the Creator Research academic layout, with heading detection and page numbering.
- Certificates are generated per publication and stored privately, downloadable by the author and staff.
- The active publication template (colours, header/footer text, name) is editable in **Moderator → Publication Templates**. Existing files are not regenerated.

---

## 8. Email

- 13 branded transactional templates: welcome, verification, submission confirmation, approval, rejection, revision request, publication, password reset, application received/approved/rejected/information-required, contact acknowledgement.
- Templates are editable in **Moderator → Email Templates**, keyed by event, with enable/disable switches.
- Delivery uses the Resend SDK (or SMTP); every attempt is written to `email_logs` (`ACCEPTED`, `SENT`, `FAILED`, `SKIPPED`) with the provider message id, an actionable error message and a deduplication key so repeated actions cannot send duplicates.
- **Moderator → Email Templates** shows the active transport and sender, and provides **Send test email**, which reports whether Resend accepted or rejected the request and lists the ten most recent delivery attempts.
- Resend's test sender (`onboarding@resend.dev`) only delivers to the address that owns the Resend account. For real recipients, verify a domain in Resend and point `EMAIL_FROM` at it.
- Contact replies are sent from the moderation workspace and recorded.

---

## 9. Files and privacy

- Uploads live under `STORAGE_DIR` (`manuscripts/`, `publications/`, `certificates/`), outside the public web root.
- `/api/files/[id]` checks the session and ownership on every request. Manuscripts are available only to the owning researcher and staff. Publication PDFs and certificates become publicly downloadable only after the paper is `PUBLISHED`.
- Responses set `X-Content-Type-Options: nosniff`, an inline/attachment disposition and a restrictive frame policy.
- Manuscript filenames are sanitised; stored names are random and path traversal is rejected.

---

## 10. Security notes

- Server-side RBAC on every layout, page and server action; the UI hiding a link is never the only control.
- Zod validation on all inputs; Prisma parameterised queries; escaped rendering and sanitised moderator HTML for guidelines.
- Rate limiting on login, registration and contact submissions (in-memory fixed window; use a shared store such as Redis for multi-instance deployments).
- HTTP-only, SameSite=Lax session cookies; secure cookies in production; password changes verify the current password; suspended accounts lose sessions.
- Audit log for submissions, reviews, publications, application decisions, role changes, settings and template edits.
- Uploads validated by magic bytes and served from private storage.

---

## 11. Seed data and demo accounts

`npm run db:seed` creates reference data and clearly labelled sample content:

- Moderator account from `MODERATOR_*` environment variables.
- Demo administrator and researcher accounts (development credentials are documented in `.env`).
- Eight research categories, default website settings, email templates, an active publication template, volumes/issues for 2026.
- Three published sample papers with generated PDFs and a submitted sample paper. Every sample paper carries `isSampleData` and a visible **Sample data** badge.

Demo passwords must be changed before any real deployment.

---

## 12. Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server. |
| `npm run build` / `npm start` | Production build and server. |
| `npm run typecheck` | TypeScript check. |
| `npm run db:generate` | Regenerate the Prisma client. |
| `npm run db:migrate` | Create/apply development migrations. |
| `npm run db:deploy` | Apply migrations in production. |
| `npm run db:seed` | Seed reference data and sample content. |
| `npm run db:reset` | **Destructive**: reset the database and re-run migrations/seed. |
| `npm run create-moderator` | Create or repair the moderator account from environment variables. |

---

## 13. Deployment checklist

1. Provision PostgreSQL and set `DATABASE_URL`.
2. Run `npm run db:deploy` (do not run `db:reset` against production).
3. Set a strong `MODERATOR_PASSWORD`; remove or rotate `MODERATOR_SETUP_TOKEN` after provisioning.
4. Configure SMTP or Resend and verify a test email (delivery is logged in `email_logs`).
5. Mount persistent storage at `STORAGE_DIR`; serverless filesystems are ephemeral, so use a persistent volume or replace the storage adapter before going live.
6. Serve over HTTPS so session cookies are marked `Secure`.
7. Seed reference data only once; inspect and remove sample publications if they should not appear publicly.
8. Set `APP_URL` to the public origin so email links resolve correctly.

---

## 14. Known limitations

- Payments are architectural only; no gateway is integrated and collection is disabled.
- Email delivery requires SMTP or Resend. Without a transport, messages are logged only.
- File storage is local filesystem based; use persistent storage or an object-store adapter in serverless environments.
- Rate limiting is per-process in memory.
- The default PDF fonts use the standard PDF font set, so characters outside the WinAnsi range are replaced in generated PDFs.
