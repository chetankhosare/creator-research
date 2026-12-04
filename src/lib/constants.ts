import type { ApplicationStatus, PaperStatus, Role } from "@prisma/client";

export const SITE = {
  name: "Creator Research",
  shortName: "Creator Research",
  tagline: "Advancing Knowledge Through Research.",
  supportEmail: "support@creatorresearch.org",
};

export const ROLE_LABELS: Record<Role, string> = {
  MODERATOR: "Moderator",
  ADMIN: "Administrator",
  RESEARCHER: "Researcher",
};

export type StatusMeta = {
  label: string;
  description: string;
  badge: string;
  dot: string;
};

export const PAPER_STATUS: Record<PaperStatus, StatusMeta> = {
  DRAFT: {
    label: "Draft",
    description: "Saved by the researcher and not yet submitted.",
    badge: "bg-stone-100 text-stone-700 ring-stone-200",
    dot: "bg-stone-400",
  },
  SUBMITTED: {
    label: "Submitted",
    description: "Received and awaiting an editorial reviewer.",
    badge: "bg-navy-50 text-navy-700 ring-navy-200",
    dot: "bg-navy-500",
  },
  UNDER_REVIEW: {
    label: "Under Review",
    description: "An administrator is currently assessing the manuscript.",
    badge: "bg-amber-50 text-amber-800 ring-amber-200",
    dot: "bg-amber-500",
  },
  REVISION_REQUESTED: {
    label: "Revision Requested",
    description: "The researcher has been asked to revise the manuscript.",
    badge: "bg-orange-50 text-orange-800 ring-orange-200",
    dot: "bg-orange-500",
  },
  RESUBMITTED: {
    label: "Resubmitted",
    description: "A revised manuscript has been uploaded and awaits review.",
    badge: "bg-sky-50 text-sky-800 ring-sky-200",
    dot: "bg-sky-500",
  },
  APPROVED: {
    label: "Approved",
    description: "Accepted for publication and awaiting preparation.",
    badge: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  REJECTED: {
    label: "Rejected",
    description: "The manuscript was not accepted for publication.",
    badge: "bg-rose-50 text-rose-800 ring-rose-200",
    dot: "bg-rose-500",
  },
  READY_FOR_PUBLICATION: {
    label: "Ready for Publication",
    description: "Formatted publication document generated and awaiting publication.",
    badge: "bg-indigo-50 text-indigo-800 ring-indigo-200",
    dot: "bg-indigo-500",
  },
  PUBLISHED: {
    label: "Published",
    description: "Published in the Creator Research digital library.",
    badge: "bg-teal-50 text-teal-800 ring-teal-200",
    dot: "bg-teal-600",
  },
};

export const ARTICLE_STATUSES: PaperStatus[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "REVISION_REQUESTED",
  "RESUBMITTED",
  "APPROVED",
  "REJECTED",
  "READY_FOR_PUBLICATION",
  "PUBLISHED",
];

export const APPLICATION_STATUS: Record<
  ApplicationStatus,
  { label: string; badge: string; description: string }
> = {
  PENDING: {
    label: "Pending",
    badge: "bg-navy-50 text-navy-700 ring-navy-200",
    description: "Your application has been received and is waiting for moderator review.",
  },
  UNDER_REVIEW: {
    label: "Under Review",
    badge: "bg-amber-50 text-amber-800 ring-amber-200",
    description: "The moderator is currently reviewing your application.",
  },
  INFORMATION_REQUIRED: {
    label: "Information Required",
    badge: "bg-orange-50 text-orange-800 ring-orange-200",
    description: "The moderator needs more information before a decision can be made.",
  },
  APPROVED: {
    label: "Approved",
    badge: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    description: "Your administrative access has been approved.",
  },
  REJECTED: {
    label: "Not Approved",
    badge: "bg-rose-50 text-rose-800 ring-rose-200",
    description: "Your application for administrative access was not approved.",
  },
};

export const RESEARCH_TYPES = [
  "Original Research",
  "Review Article",
  "Case Study",
  "Short Communication",
  "Survey and Analysis",
  "Theoretical Paper",
  "Technical Note",
] as const;

export const LANGUAGES = ["English"] as const;

export const COUNTRIES = [
  "Afghanistan", "Albania", "Algeria", "Argentina", "Australia", "Austria", "Bahrain",
  "Bangladesh", "Belgium", "Bhutan", "Bolivia", "Brazil", "Brunei", "Bulgaria", "Cambodia",
  "Cameroon", "Canada", "Chile", "China", "Colombia", "Croatia", "Cuba", "Cyprus",
  "Czech Republic", "Denmark", "Ecuador", "Egypt", "Estonia", "Ethiopia", "Finland",
  "France", "Georgia", "Germany", "Ghana", "Greece", "Hungary", "Iceland", "India",
  "Indonesia", "Iran", "Iraq", "Ireland", "Israel", "Italy", "Jamaica", "Japan", "Jordan",
  "Kazakhstan", "Kenya", "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon", "Libya",
  "Lithuania", "Luxembourg", "Malaysia", "Maldives", "Malta", "Mauritius", "Mexico",
  "Moldova", "Mongolia", "Montenegro", "Morocco", "Myanmar", "Nepal", "Netherlands",
  "New Zealand", "Nigeria", "North Macedonia", "Norway", "Oman", "Pakistan", "Palestine",
  "Panama", "Paraguay", "Peru", "Philippines", "Poland", "Portugal", "Qatar", "Romania",
  "Russia", "Rwanda", "Saudi Arabia", "Senegal", "Serbia", "Singapore", "Slovakia",
  "Slovenia", "South Africa", "South Korea", "Spain", "Sri Lanka", "Sudan", "Sweden",
  "Switzerland", "Syria", "Taiwan", "Tajikistan", "Tanzania", "Thailand", "Tunisia",
  "Turkey", "Turkmenistan", "Uganda", "Ukraine", "United Arab Emirates",
  "United Kingdom", "United States", "Uruguay", "Uzbekistan", "Venezuela", "Vietnam",
  "Yemen", "Zambia", "Zimbabwe", "Other",
] as const;

export const DESIGNATIONS = [
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Lecturer",
  "Research Scholar",
  "PhD Candidate",
  "Postdoctoral Researcher",
  "Scientist",
  "Research Associate",
  "Graduate Student",
  "Undergraduate Student",
  "Industry Researcher",
  "Independent Researcher",
  "Other",
] as const;

export const DECLARATIONS = [
  {
    key: "original",
    label: "Original research declaration",
    text: "I confirm that this manuscript is my original work, has not been published previously, and is not under consideration elsewhere.",
  },
  {
    key: "copyright",
    label: "Copyright ownership",
    text: "I confirm that I own or have secured all necessary rights to the content, figures and data in this manuscript.",
  },
  {
    key: "ethics",
    label: "Plagiarism & ethical compliance",
    text: "I confirm the work is free from plagiarism and complies with applicable research ethics and consent requirements.",
  },
  {
    key: "guidelines",
    label: "Publication guidelines",
    text: "I have read and agree to the Creator Research publication guidelines and review process.",
  },
  {
    key: "coauthors",
    label: "Co-author approval",
    text: "All co-authors have reviewed this submission and approved its submission to Creator Research.",
  },
] as const;

export function dashboardPathFor(role: Role) {
  if (role === "MODERATOR") return "/moderator";
  if (role === "ADMIN") return "/admin";
  return "/dashboard";
}
