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

export const metadata: Metadata = {
  title: "RoleBrief",
  description:
    "Curated role-based AI updates, model releases, and workflow insights tailored to your role.",
  openGraph: {
    title: "RoleBrief",
    description:
      "Curated role-based AI updates, model releases, and workflow insights tailored to your role.",
    type: "website",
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
