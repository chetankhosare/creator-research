export type PaperFormAuthor = {
  fullName: string;
  email: string;
  institution: string;
  department: string;
  country: string;
  designation: string;
  isCorresponding: boolean;
};

export type PaperFormDeclarationKey =
  | "original"
  | "copyright"
  | "ethics"
  | "guidelines"
  | "coauthors";

export type PaperFormPayload = {
  title: string;
  abstract: string;
  keywords: string[];
  categoryId: string;
  subject: string;
  researchType: string;
  language: string;
  authorCount: number;
  authors: PaperFormAuthor[];
  declarations: Record<PaperFormDeclarationKey, boolean>;
};

export function emptyAuthor(isCorresponding = false): PaperFormAuthor {
  return {
    fullName: "",
    email: "",
    institution: "",
    department: "",
    country: "",
    designation: "",
    isCorresponding,
  };
}

export const emptyPaperPayload: PaperFormPayload = {
  title: "",
  abstract: "",
  keywords: [],
  categoryId: "",
  subject: "",
  researchType: "Original Research",
  language: "English",
  authorCount: 1,
  authors: [emptyAuthor(true)],
  declarations: {
    original: false,
    copyright: false,
    ethics: false,
    guidelines: false,
    coauthors: false,
  },
};
