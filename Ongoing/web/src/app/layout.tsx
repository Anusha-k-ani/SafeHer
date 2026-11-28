import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.built.css";
import { RiskAlertDock } from "@/components/suraksha/RiskAlertButton";
import { SessionProvider } from "@/lib/suraksha/session-context";
import { SESSION_COOKIE, sessionFromTokens } from "@/lib/suraksha/auth";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SurakshaSetu — Safe Spaces. Stronger Communities.",
  description: "A smarter way to report concerns, understand safety patterns and help communities build safer public spaces.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jar = await cookies();
  const session = await sessionFromTokens(jar.get(SESSION_COOKIE)?.value);
  const initialUser = session
    ? { id: session.id, name: session.name, role: session.role, username: session.username || session.name }
    : null;

  return (
    <html lang="en" className={`h-full ${manrope.variable} ${fraunces.variable}`}>
      <body className="flex min-h-full flex-col bg-[#EEF4F8] text-[#0B1D33] antialiased">
        <SessionProvider initialUser={initialUser}>
          {children}
          <RiskAlertDock />
        </SessionProvider>
      </body>
    </html>
  );
}
