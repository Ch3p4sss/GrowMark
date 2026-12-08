import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GrowMark — Marketing asistido para tu negocio",
  description:
    "Crea textos listos para publicar, comparte tu enlace de WhatsApp y mide las ganancias de tu negocio en Soles (S/).",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "GrowMark",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0B6B57",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-PE">
      <body className="min-h-dvh bg-brand-cream text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
