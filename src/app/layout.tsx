import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "@fontsource-variable/archivo/wdth.css";
import "@/styles/globals.css";
import { Toaster } from "sonner";
import { StoreProvider } from "@/context/StoreContext";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { BagDrawer } from "@/components/bag/BagDrawer";
import { SearchDialog } from "@/components/search/SearchDialog";
import { ScrollProgress } from "@/components/ui/ScrollProgress";

export const metadata: Metadata = {
  title: {
    default: "SELAVA — Architectural Shirting",
    template: "%s · SELAVA",
  },
  description:
    "SELAVA is an independent shirt house and design portfolio crafting crisp poplin, washed Belgian linen, heavyweight twill overshirts, and garment-dyed oxfords.",
};

const themeInitScript = `
  (function() {
    try {
      var saved = window.localStorage.getItem('selava:theme:v1');
      if (saved === '"dark"' || saved === 'dark') {
        document.documentElement.classList.add('dark');
      }
    } catch (e) {}
  })();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={GeistSans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans bg-bg text-fg antialiased min-h-dvh flex flex-col">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <StoreProvider>
          <ScrollProgress />
          <Navbar />
          <main id="main-content" className="flex-1 w-full">
            {children}
          </main>
          <Footer />
          <BagDrawer />
          <SearchDialog />
          <Toaster
            position="bottom-center"
            toastOptions={{
              style: {
                background: "var(--fg)",
                color: "var(--bg)",
                border: "none",
                borderRadius: "22px",
                padding: "12px 18px",
                fontSize: "14px",
                boxShadow: "var(--shadow-lift)",
              },
            }}
          />
        </StoreProvider>
      </body>
    </html>
  );
}
