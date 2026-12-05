import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/inter-tight";
import "@fontsource-variable/noto-sans-devanagari";
import "./globals.css";
import { ToastProvider } from "@/components/shared/Toast";

export const metadata: Metadata = {
  title: {
    default: "Pahunch",
    template: "%s · Pahunch",
  },
  description:
    "From hospital prescription to a verified, completed diagnostic test. Frontend prototype.",
};

export const viewport: Viewport = {
  themeColor: "#faf7ef",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
