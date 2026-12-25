import type { Metadata, Viewport } from "next";
import { Host_Grotesk } from "next/font/google";
import "./globals.css";

const grotesk = Host_Grotesk({
  variable: "--font-grotesk",
  subsets: ["latin"],
});

const title = "Muhammad Ali Awan, software engineer";
const description =
  "Full-stack developer working in TypeScript, Next.js and Python. See my work, and watch how you read it.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#050505" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={grotesk.variable}>
      <body>{children}</body>
    </html>
  );
}
