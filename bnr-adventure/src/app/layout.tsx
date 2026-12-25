import type { Metadata, Viewport } from "next";
import { Figtree, Schibsted_Grotesk } from "next/font/google";
import MobileShell from "@/frontend/components/layout/MobileShell";
import DataProvider from "@/frontend/data/swr";
import { Toaster } from "sonner";
import "@/app/globals.css";

// Headings and figures: Schibsted Grotesk, a sturdy grotesk with some character.
// Body and UI: Figtree, friendly and legible at small sizes on phones.
// next/font downloads both at build time and serves them from this site.
const display = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const sans = Figtree({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Biyahe ni Ray — Mountain, Island & Heritage Adventures",
  description: "Thoughtful mountain, island, and heritage adventures across the Philippines.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // lets the app bars extend under the notch and home indicator
  interactiveWidget: "resizes-content", // keeps pinned buttons above the Android keyboard
  themeColor: "#183a2b",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`} data-scroll-behavior="smooth">
      <body className="font-sans antialiased bg-sand text-ink">
        <DataProvider>
          <MobileShell>{children}</MobileShell>
        </DataProvider>
        {/* Short confirmations (saved trip, payment verified). On phones it sits above the tab bar. */}
        <Toaster
          position="bottom-center"
          richColors
          closeButton
          duration={3500}
          mobileOffset={{ bottom: "calc(4.5rem + env(safe-area-inset-bottom, 0px))" }}
          toastOptions={{ className: "font-sans" }}
        />
      </body>
    </html>
  );
}
