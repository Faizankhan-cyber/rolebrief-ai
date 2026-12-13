import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://rolebrief-ai-project.vercel.app";
const SITE_TITLE = "RoleBrief — AI-Curated Tech & Cloud Briefings by Role";
const SITE_DESCRIPTION =
  "Daily Gemini-curated tech, cloud, and cybersecurity briefings tailored to your engineering role — signal without the noise.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | RoleBrief",
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: "RoleBrief",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-50 selection:bg-indigo-500/30 selection:text-indigo-200">
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
