import type { Metadata } from "next";
import { Archivo_Black, IBM_Plex_Mono } from "next/font/google";
import { AppBackground } from "@/components/ui/app-background";
import { ToastProvider } from "@/lib/toast-context";
import { ToastContainer } from "@/components/ui/toast-container";
import "./globals.css";

const brutal = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-brutal",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "CineCouch",
  description:
    "A raw, private space to watch YouTube together. No signup. Just a link.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${brutal.variable} ${mono.variable} font-mono antialiased`}>
        <ToastProvider>
          <AppBackground>{children}</AppBackground>
          <ToastContainer />
        </ToastProvider>
      </body>
    </html>
  );
}
