import type { Metadata } from "next";
import {
  Bricolage_Grotesque,
  Geist_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import "lenis/dist/lenis.css";

import { LiquidGlassDefs } from "@/components/system/liquid-glass-defs";
import { SmoothScrollProvider } from "@/components/system/smooth-scroll-provider";
import { MouseSpotlight } from "@/components/ui/mouse-spotlight";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/hooks/use-auth";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Materix",
  description:
    "Manajemen berkas akademik dengan pengorganisasian cerdas dan pemrosesan lokal.",
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/favicon.ico",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${jakartaSans.variable} ${bricolage.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col text-fg">
        <LiquidGlassDefs />
        <MouseSpotlight />
        <SmoothScrollProvider>
          <AuthProvider>
            {children}
            <Toaster />
          </AuthProvider>
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
