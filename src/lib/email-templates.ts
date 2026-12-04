/**
 * Branded HTML email layout and the default editable email templates.
 * Templates are stored in the database and may be edited by the moderator.
 * Placeholders use the {{variableName}} syntax.
 */

export type DefaultEmailTemplate = {
  key: string;
  name: string;
  subject: string;
  bodyHtml: string;
};

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function emailLayout(content: string) {
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Creator Research</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f1ea;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f1ea;padding:32px 12px;">
  <tr>
    <td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:100%;background-color:#ffffff;border:1px solid #e4e1d8;border-radius:2px;overflow:hidden;">
        <tr>
          <td style="background-color:#0b2038;padding:28px 36px;border-bottom:3px solid #1f65a8;">
            <div style="font-family:Georgia,'Times New Roman',serif;font-size:23px;letter-spacing:0.04em;color:#ffffff;">CREATOR <span style="font-weight:normal;">RESEARCH</span></div>
            <div style="font-family:Arial,Helvetica,sans-serif;font-size:9px;letter-spacing:0.22em;text-transform:uppercase;color:#9fb6cf;padding-top:7px;">Research Submission &amp; Publication</div>
          </td>
        </tr>
        <tr>
          <td style="padding:36px 36px 28px 36px;font-family:Georgia,'Times New Roman',serif;font-size:15px;line-height:1.7;color:#26313d;">
            ${content}
          </td>
        </tr>
        <tr>
          <td style="padding:22px 36px 28px 36px;border-top:1px solid #e4e1d8;background-color:#fbfaf7;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.7;color:#6b7785;">
            <p style="margin:0 0 4px 0;color:#0b2038;font-weight:bold;letter-spacing:0.04em;">CREATOR RESEARCH</p>
            <p style="margin:0;">This message was sent by the Creator Research publication platform. Please do not reply directly to this automated email.</p>
            <p style="margin:8px 0 0 0;">&copy; ${year} Creator Research. All rights reserved.</p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

const signOff = `<p style="margin:24px 0 0 0;">Regards,<br /><strong>Creator Research</strong><br /><span style="font-family:Arial,sans-serif;font-size:12px;color:#6b7785;">Editorial &amp; Administration Team</span></p>`;

export const DEFAULT_EMAIL_TEMPLATES: DefaultEmailTemplate[] = [
  {
    key: "welcome",
    name: "Registration confirmation",
    subject: "Welcome to Creator Research",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">Welcome to Creator Research. Your researcher account has been created successfully.</p>
<p style="margin:0 0 16px 0;">You can now prepare and submit research papers, follow each stage of the editorial review and access your published work in the Creator Research digital library.</p>
<p style="margin:0 0 16px 0;"><a href="{{loginUrl}}" style="display:inline-block;background-color:#0b2038;color:#ffffff;padding:11px 22px;text-decoration:none;font-family:Arial,sans-serif;font-size:13px;letter-spacing:0.03em;">Sign in to your account</a></p>
<p style="margin:0;font-family:Arial,sans-serif;font-size:12px;color:#6b7785;">If the button does not work, use this link: {{loginUrl}}</p>
${signOff}`,
  },
  {
    key: "verify_email",
    name: "Email verification",
    subject: "Verify your Creator Research email address",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">Please confirm your email address to activate your Creator Research account.</p>
<p style="margin:0 0 16px 0;"><a href="{{verifyUrl}}" style="display:inline-block;background-color:#0b2038;color:#ffffff;padding:11px 22px;text-decoration:none;font-family:Arial,sans-serif;font-size:13px;">Verify email address</a></p>
<p style="margin:0 0 8px 0;font-family:Arial,sans-serif;font-size:12px;color:#6b7785;">This link expires in {{expiresIn}}.</p>
<p style="margin:0;font-family:Arial,sans-serif;font-size:12px;color:#6b7785;word-break:break-all;">{{verifyUrl}}</p>
${signOff}`,
  },
  {
    key: "paper_submitted",
    name: "Paper submission confirmation",
    subject: "Research Paper Submitted Successfully - {{paperId}}",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">Thank you for submitting your research paper to Creator Research. Your manuscript has been received and is awaiting editorial review.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid #e4e1d8;border-collapse:collapse;margin:0 0 18px 0;font-family:Arial,sans-serif;font-size:13px;">
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;width:38%;">Paper title</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{paperTitle}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;">Registration ID</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;font-family:ui-monospace,Consolas,monospace;">{{paperId}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;">Submitted on</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{submissionDate}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;color:#6b7785;">Current status</td><td style="padding:10px 14px;">Submitted — awaiting review</td></tr>
</table>
<p style="margin:0 0 16px 0;">You can track the progress of your submission at any time from your researcher dashboard.</p>
<p style="margin:0 0 16px 0;"><a href="{{paperUrl}}" style="display:inline-block;background-color:#0b2038;color:#ffffff;padding:11px 22px;text-decoration:none;font-family:Arial,sans-serif;font-size:13px;">Track this submission</a></p>
<p style="margin:0;font-family:Arial,sans-serif;font-size:12px;color:#6b7785;">Please keep your registration ID for future correspondence.</p>
${signOff}`,
  },
  {
    key: "paper_approved",
    name: "Paper approved",
    subject: "Your Research Paper Has Been Approved - {{paperId}}",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">We are pleased to inform you that your research paper has been approved following editorial review.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid #e4e1d8;border-collapse:collapse;margin:0 0 18px 0;font-family:Arial,sans-serif;font-size:13px;">
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;width:38%;">Paper title</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{paperTitle}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;">Registration ID</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;font-family:ui-monospace,Consolas,monospace;">{{paperId}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;color:#6b7785;">Approval date</td><td style="padding:10px 14px;">{{decisionDate}}</td></tr>
</table>
{{commentsBlock}}
<p style="margin:0 0 16px 0;">Your paper now moves to the publication preparation stage. The editorial team will format your manuscript using the official Creator Research publication template. You will receive a further notification once it is published in the research library.</p>
<p style="margin:0;"><a href="{{paperUrl}}" style="color:#1f65a8;">View your submission</a></p>
${signOff}`,
  },
  {
    key: "paper_rejected",
    name: "Paper rejected",
    subject: "Research Paper Review Result - {{paperId}}",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">Thank you for submitting your research paper to Creator Research. We appreciate the time and effort invested in your work.</p>
<p style="margin:0 0 16px 0;">After careful editorial review, we regret to inform you that your manuscript has not been accepted for publication at this time.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid #e4e1d8;border-collapse:collapse;margin:0 0 18px 0;font-family:Arial,sans-serif;font-size:13px;">
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;width:38%;">Paper title</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{paperTitle}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;">Registration ID</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;font-family:ui-monospace,Consolas,monospace;">{{paperId}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;color:#6b7785;">Decision</td><td style="padding:10px 14px;color:#9f1239;">Not accepted for publication</td></tr>
</table>
<p style="margin:0 0 6px 0;font-family:Arial,sans-serif;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#6b7785;">Reason for decision</p>
<p style="margin:0 0 18px 0;background-color:#fbfaf7;border-left:3px solid #9f1239;padding:12px 16px;">{{rejectionReason}}</p>
{{commentsBlock}}
<p style="margin:0 0 16px 0;">If you believe this decision requires clarification, you are welcome to contact the editorial office.</p>
<p style="margin:0;"><a href="{{supportUrl}}" style="color:#1f65a8;">Contact Creator Research</a></p>
${signOff}`,
  },
  {
    key: "revision_requested",
    name: "Revision requested",
    subject: "Revision Required for Your Research Paper - {{paperId}}",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">The editorial reviewer has assessed your manuscript and has requested revisions before a final decision can be made.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid #e4e1d8;border-collapse:collapse;margin:0 0 18px 0;font-family:Arial,sans-serif;font-size:13px;">
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;width:38%;">Paper title</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{paperTitle}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;color:#6b7785;">Registration ID</td><td style="padding:10px 14px;font-family:ui-monospace,Consolas,monospace;">{{paperId}}</td></tr>
</table>
<p style="margin:0 0 6px 0;font-family:Arial,sans-serif;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#6b7785;">Required corrections</p>
<p style="margin:0 0 18px 0;background-color:#fbfaf7;border-left:3px solid #b45309;padding:12px 16px;">{{revisionInstructions}}</p>
{{commentsBlock}}
<p style="margin:0 0 16px 0;">Please upload a revised manuscript from your submission page. Your previous versions are preserved in the submission record.</p>
<p style="margin:0;"><a href="{{paperUrl}}" style="display:inline-block;background-color:#0b2038;color:#ffffff;padding:11px 22px;text-decoration:none;font-family:Arial,sans-serif;font-size:13px;">Upload revised paper</a></p>
${signOff}`,
  },
  {
    key: "paper_published",
    name: "Paper published",
    subject: "Your Research Paper Is Now Published - {{paperId}}",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">Congratulations. Your research paper is now published in the Creator Research digital library.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid #e4e1d8;border-collapse:collapse;margin:0 0 18px 0;font-family:Arial,sans-serif;font-size:13px;">
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;width:38%;">Paper title</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{paperTitle}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;">Registration ID</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;font-family:ui-monospace,Consolas,monospace;">{{paperId}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;">Publication date</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{publicationDate}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;color:#6b7785;">Volume &amp; issue</td><td style="padding:10px 14px;">{{volumeIssue}}</td></tr>
</table>
<p style="margin:0 0 16px 0;">Your publication details, formatted PDF and publication certificate are available from your dashboard.</p>
<p style="margin:0 0 18px 0;"><a href="{{paperUrl}}" style="display:inline-block;background-color:#0b2038;color:#ffffff;padding:11px 22px;text-decoration:none;font-family:Arial,sans-serif;font-size:13px;margin-right:8px;">View published paper</a></p>
<p style="margin:0;"><a href="{{downloadUrl}}" style="color:#1f65a8;">Download publication PDF</a>{{certificateLink}}</p>
${signOff}`,
  },
  {
    key: "password_reset",
    name: "Password reset",
    subject: "Reset Your Creator Research Password",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">We received a request to reset the password for your Creator Research account.</p>
<p style="margin:0 0 16px 0;"><a href="{{resetUrl}}" style="display:inline-block;background-color:#0b2038;color:#ffffff;padding:11px 22px;text-decoration:none;font-family:Arial,sans-serif;font-size:13px;">Reset password</a></p>
<p style="margin:0 0 8px 0;font-family:Arial,sans-serif;font-size:12px;color:#6b7785;">This link expires in {{expiresIn}} and can be used only once.</p>
<p style="margin:0 0 16px 0;font-family:Arial,sans-serif;font-size:12px;color:#6b7785;">If you did not request a password reset, no action is required.</p>
<p style="margin:0;font-family:Arial,sans-serif;font-size:12px;color:#6b7785;word-break:break-all;">{{resetUrl}}</p>
${signOff}`,
  },
  {
    key: "admin_application_received",
    name: "Admin application received",
    subject: "Admin Access Request Received - Creator Research",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">Thank you for your interest in joining the Creator Research administration team. Your application for administrative access has been received.</p>
<p style="margin:0 0 16px 0;">Your application will be reviewed by the Creator Research Moderator. You will receive an email notification once a decision has been made. You can also follow the status of your application from your account.</p>
<p style="margin:0 0 16px 0;"><a href="{{statusUrl}}" style="display:inline-block;background-color:#0b2038;color:#ffffff;padding:11px 22px;text-decoration:none;font-family:Arial,sans-serif;font-size:13px;">Check application status</a></p>
<p style="margin:0;font-family:Arial,sans-serif;font-size:12px;color:#6b7785;">Administrative access is not granted until the moderator has approved your application.</p>
${signOff}`,
  },
  {
    key: "admin_application_approved",
    name: "Admin access approved",
    subject: "Your Admin Access Has Been Approved - Creator Research",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">Congratulations!</p>
<p style="margin:0 0 16px 0;">Your request for administrative access to Creator Research has been approved by our Moderator.</p>
<p style="margin:0 0 16px 0;">You can now access your Admin account and manage research paper submissions, review applications and assist with publication management.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid #e4e1d8;border-collapse:collapse;margin:0 0 18px 0;font-family:Arial,sans-serif;font-size:13px;">
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;width:38%;">Name</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{name}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;">Registered email</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{email}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;">Account role</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">Administrator</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;color:#6b7785;">Approval date</td><td style="padding:10px 14px;">{{approvalDate}}</td></tr>
</table>
<p style="margin:0 0 16px 0;"><a href="{{loginUrl}}" style="display:inline-block;background-color:#0b2038;color:#ffffff;padding:11px 22px;text-decoration:none;font-family:Arial,sans-serif;font-size:13px;">Sign in to the admin dashboard</a></p>
<p style="margin:0;">Welcome to the Creator Research administration team.</p>
${signOff}`,
  },
  {
    key: "admin_application_rejected",
    name: "Admin access not approved",
    subject: "Update on Your Admin Access Application - Creator Research",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">Thank you for your interest in joining the Creator Research administration team.</p>
<p style="margin:0 0 16px 0;">After reviewing your application, we regret to inform you that your request for administrative access has not been approved.</p>
<p style="margin:0 0 6px 0;font-family:Arial,sans-serif;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#6b7785;">Reason</p>
<p style="margin:0 0 18px 0;background-color:#fbfaf7;border-left:3px solid #9f1239;padding:12px 16px;">{{rejectionReason}}</p>
<p style="margin:0 0 16px 0;">Thank you for your interest and understanding.</p>
${signOff}`,
  },
  {
    key: "admin_application_info_required",
    name: "Admin application information required",
    subject: "Additional Information Required for Your Admin Application",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">The moderator has reviewed your application for administrative access and requires some additional information before a decision can be made.</p>
<p style="margin:0 0 6px 0;font-family:Arial,sans-serif;font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#6b7785;">Message from the moderator</p>
<p style="margin:0 0 18px 0;background-color:#fbfaf7;border-left:3px solid #b45309;padding:12px 16px;">{{moderatorMessage}}</p>
<p style="margin:0 0 16px 0;">Please update your application with the requested details. Once you resubmit, your application will return to the review queue.</p>
<p style="margin:0;"><a href="{{statusUrl}}" style="display:inline-block;background-color:#0b2038;color:#ffffff;padding:11px 22px;text-decoration:none;font-family:Arial,sans-serif;font-size:13px;">Update your application</a></p>
${signOff}`,
  },
  {
    key: "contact_received",
    name: "Contact message received",
    subject: "We received your message - Creator Research",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">Thank you for contacting Creator Research. Your message regarding "{{subject}}" has been received and our team will respond as soon as possible.</p>
<p style="margin:0;font-family:Arial,sans-serif;font-size:12px;color:#6b7785;">For reference, a copy of your message is recorded in our enquiry system.</p>
${signOff}`,
  },
  {
    key: "moderator_new_application",
    name: "Moderator: new admin application",
    subject: "New Admin Access Application - {{name}}",
    bodyHtml: `<p style="margin:0 0 16px 0;">A new application for administrative access has been submitted.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid #e4e1d8;border-collapse:collapse;margin:0 0 18px 0;font-family:Arial,sans-serif;font-size:13px;">
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;width:38%;">Applicant</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{name}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;">Email</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{email}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;">Organization</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{organization}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;color:#6b7785;">Designation</td><td style="padding:10px 14px;">{{designation}}</td></tr>
</table>
<p style="margin:0;"><a href="{{reviewUrl}}" style="display:inline-block;background-color:#0b2038;color:#ffffff;padding:11px 22px;text-decoration:none;font-family:Arial,sans-serif;font-size:13px;">Review application</a></p>
${signOff}`,
  },
  {
    key: "test_email",
    name: "Moderator: test email",
    subject: "Creator Research test email",
    bodyHtml: `<p style="margin:0 0 16px 0;">Dear {{name}},</p>
<p style="margin:0 0 16px 0;">This is a test message sent from the Creator Research moderation workspace to confirm that transactional email delivery is configured correctly.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border:1px solid #e4e1d8;border-collapse:collapse;margin:0 0 18px 0;font-family:Arial,sans-serif;font-size:13px;">
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;width:38%;">Transport</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{provider}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;border-bottom:1px solid #e4e1d8;color:#6b7785;">Sender</td><td style="padding:10px 14px;border-bottom:1px solid #e4e1d8;">{{senderAddress}}</td></tr>
  <tr><td style="padding:10px 14px;background-color:#fbfaf7;color:#6b7785;">Requested at</td><td style="padding:10px 14px;">{{sentAt}}</td></tr>
</table>
<p style="margin:0;font-family:Arial,sans-serif;font-size:12px;color:#6b7785;">If you received this message, the transport accepted the request and delivered it to your inbox. Delivery status for individual messages is recorded in the email log.</p>
${signOff}`,
  },
];

// These variables are composed by trusted server code and may contain markup.
const RAW_EMAIL_VARIABLES = new Set(["commentsBlock", "certificateLink"]);

export function applyEmailVariables(template: string, variables: Record<string, string>) {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key: string) => {
    const value = variables[key];
    if (value === undefined) return match;
    return RAW_EMAIL_VARIABLES.has(key) ? value : escapeHtml(value);
  });
}

export function findDefaultTemplate(key: string) {
  return DEFAULT_EMAIL_TEMPLATES.find((template) => template.key === key) ?? null;
}
