import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Creator Research — Research Submission & Publication",
    template: "%s · Creator Research",
  },
  description:
    "Creator Research is an academic research platform for submitting, reviewing and publishing research across disciplines.",
  applicationName: "Creator Research",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
