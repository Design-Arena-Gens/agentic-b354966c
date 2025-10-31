import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Splitwise AI | Intelligent Expense Collaboration",
  description:
    "AI-first expense collaboration platform powered by Convex, Clerk, Inngest, Gemini, and Resend.",
  metadataBase: new URL("https://agentic-b354966c.vercel.app"),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-background font-sans text-foreground`}>
        <div className="noise-bg relative min-h-screen overflow-hidden">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-aurora opacity-70 blur-3xl" />
          <Providers>
            <main className="relative z-10 min-h-screen">{children}</main>
          </Providers>
        </div>
      </body>
    </html>
  );
}
