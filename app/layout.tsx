import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SiteHeader } from "@/components/site-header";
import { StorageNotice } from "@/components/storage-notice";
import { MotionSync } from "@/components/motion-sync";
import { AiQuestionSync } from "@/features/practice/ai-question";
import { AchievementToast } from "@/components/achievement-toast";
import { ThemeProvider } from "@/components/theme-provider";
import { SectionScope } from "@/components/section-scope";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "System Design Prep", template: "%s · System Design Prep" },
  description: "Learn system design step by step and practise for interviews. Progress stays in your browser.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <a
            href="#main"
            className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
          >
            Skip to content
          </a>
          <MotionSync />
          <AiQuestionSync />
          <SectionScope>
            <SiteHeader />
            <StorageNotice />
            {/* The section's "room": a tinted band (and pattern) behind the top of each page. */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-14 -z-10 h-80 [mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
              style={{ background: "var(--section-pattern), var(--header-tint)" }}
            />
            <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none sm:py-12">
              {children}
            </main>
            <AchievementToast />
          </SectionScope>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
