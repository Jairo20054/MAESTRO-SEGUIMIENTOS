import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Script from "next/script";
import { PwaRegistration } from "@/components/pwa-registration";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: {
    default: "Maestro | Centro de progreso personal",
    template: "%s | Maestro",
  },
  description: "Un solo sistema para estudiar, crear, crecer y revisar tu progreso con claridad.",
  applicationName: "Maestro",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Maestro",
  },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f4f1e8",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head><link rel="stylesheet" href="/seguimientos/personalization.css?v=7" /></head>
      <body className={geist.variable}>
        {children}
        <PwaRegistration />
        <Script src="/seguimientos/push-client.js?v=7" strategy="afterInteractive" />
        <Script src="/seguimientos/settings.js?v=7" strategy="afterInteractive" />
      </body>
    </html>
  );
}
