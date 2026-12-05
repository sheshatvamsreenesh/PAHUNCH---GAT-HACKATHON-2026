import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/inter-tight";
import "@fontsource-variable/noto-sans-devanagari";
import "@fontsource-variable/noto-sans-kannada";
import "@fontsource-variable/noto-sans-telugu";
import "@fontsource-variable/noto-sans-tamil";
import "@fontsource-variable/noto-sans-malayalam";
import "@fontsource-variable/noto-sans-gurmukhi";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { ToastProvider } from "@/components/shared/Toast";
import { LanguageProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";

export const metadata: Metadata = {
  title: {
    default: "Pahunch",
    template: "%s · Pahunch",
  },
  description:
    "From hospital prescription to a verified, completed diagnostic test. Frontend prototype.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf7ef" },
    { media: "(prefers-color-scheme: dark)", color: "#141311" },
  ],
};

const themeInitScript = `(function(){try{var k="pahunch-theme";var m=localStorage.getItem(k);if(m!=="light"&&m!=="dark"&&m!=="system")m="system";var d=m==="dark"||(m==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=d?"dark":"light";var e=document.documentElement;e.dataset.theme=r;e.dataset.themeMode=m;e.style.colorScheme=r;}catch(_){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full">
        <ThemeProvider>
          <LanguageProvider>
            <ToastProvider>{children}</ToastProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
