import { z } from "zod";
import { COUNTRIES, DESIGNATIONS, LANGUAGES, RESEARCH_TYPES } from "./constants";

export const emailField = z
  .string({ required_error: "Email address is required" })
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .max(200);

export const passwordField = z
  .string({ required_error: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be 72 characters or fewer")
  .regex(/[A-Z]/, "Include at least one uppercase letter")
  .regex(/[a-z]/, "Include at least one lowercase letter")
  .regex(/[0-9]/, "Include at least one number");

const nameField = z.string().trim().min(2, "Enter your full name").max(120);

export const registerResearcherSchema = z.object({
  accountType: z.literal("RESEARCHER"),
  name: nameField,
  email: emailField,
  password: passwordField,
  institution: z.string().trim().min(2, "Institution is required").max(160),
  department: z.string().trim().max(160).optional().or(z.literal("")),
  country: z.enum(COUNTRIES),
  designation: z.enum(DESIGNATIONS).optional().or(z.literal("")),
});

export const registerAdminSchema = z.object({
  accountType: z.literal("ADMIN"),
  name: nameField,
  email: emailField,
  password: passwordField,
  organization: z.string().trim().min(2, "Organization is required").max(160),
  designation: z.string().trim().min(2, "Designation is required").max(120),
  applicationReason: z
    .string()
    .trim()
    .min(40, "Please describe your reason in at least 40 characters")
    .max(2000),
  additionalInformation: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password").max(72),
});

export const forgotPasswordSchema = z.object({ email: emailField });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(20),
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const contactSchema = z.object({
  name: nameField,
  email: emailField,
  subject: z.string().trim().min(3, "Add a subject").max(160),
  message: z.string().trim().min(20, "Please write at least 20 characters").max(4000),
});

export const authorSchema = z.object({
  fullName: z.string().trim().min(2, "Author name is required").max(160),
  email: emailField,
  institution: z.string().trim().min(2, "Institution is required").max(200),
  department: z.string().trim().max(160).optional().or(z.literal("")),
  country: z.enum(COUNTRIES),
  designation: z.enum(DESIGNATIONS).optional().or(z.literal("")),
  isCorresponding: z.boolean(),
});

export const submissionSchema = z.object({
  title: z.string().trim().min(10, "Title must be at least 10 characters").max(300),
  abstract: z
    .string()
    .trim()
    .min(100, "Abstract must be at least 100 characters")
    .max(6000, "Abstract must be 6,000 characters or fewer"),
  keywords: z
    .array(z.string().trim().min(2).max(60))
    .min(3, "Provide at least 3 keywords")
    .max(12, "Provide no more than 12 keywords"),
  categoryId: z.string().min(1, "Select a research category"),
  subject: z.string().trim().min(2, "Research subject is required").max(160),
  researchType: z.enum(RESEARCH_TYPES),
  language: z.enum(LANGUAGES),
  authors: z.array(authorSchema).min(1, "Add at least one author").max(20),
  declarations: z.object({
    original: z.literal(true, { errorMap: () => ({ message: "All declarations must be accepted" }) }),
    copyright: z.literal(true, { errorMap: () => ({ message: "All declarations must be accepted" }) }),
    ethics: z.literal(true, { errorMap: () => ({ message: "All declarations must be accepted" }) }),
    guidelines: z.literal(true, { errorMap: () => ({ message: "All declarations must be accepted" }) }),
    coauthors: z.literal(true, { errorMap: () => ({ message: "All declarations must be accepted" }) }),
  }),
});

export const profileSchema = z.object({
  name: nameField,
  institution: z.string().trim().max(160).optional().or(z.literal("")),
  department: z.string().trim().max(160).optional().or(z.literal("")),
  country: z.string().trim().max(80).optional().or(z.literal("")),
  designation: z.string().trim().max(120).optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  orcid: z
    .string()
    .trim()
    .regex(/^$|^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/, "ORCID must look like 0000-0002-1825-0097")
    .optional()
    .or(z.literal("")),
  bio: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const adminApplicationUpdateSchema = z.object({
  organization: z.string().trim().min(2, "Organization is required").max(160),
  designation: z.string().trim().min(2, "Designation is required").max(120),
  applicationReason: z.string().trim().min(40, "Please describe your reason in at least 40 characters").max(2000),
  additionalInformation: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const reviewDecisionSchema = z.object({
  paperId: z.string().min(1),
  decision: z.enum(["APPROVE", "REJECT", "REQUEST_REVISION", "COMMENT"]),
  comments: z.string().trim().max(4000).optional().or(z.literal("")),
  rejectionReason: z.string().trim().max(2000).optional().or(z.literal("")),
  revisionInstructions: z.string().trim().max(2000).optional().or(z.literal("")),
  publicationNotes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const publicationSchema = z.object({
  paperId: z.string().min(1),
  volumeId: z.string().min(1, "Select a volume"),
  issueId: z.string().min(1, "Select an issue"),
  publicationDate: z.string().min(1, "Select a publication date"),
  pageStart: z.coerce.number().int().positive().optional(),
  pageEnd: z.coerce.number().int().positive().optional(),
});

export function firstError(error: z.ZodError) {
  return error.issues[0]?.message ?? "Please check the submitted information.";
}

export function fieldErrors(error: z.ZodError) {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!result[key]) result[key] = issue.message;
  }
  return result;
}
