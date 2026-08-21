import type { Metadata } from "next";
import { Montserrat, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Toaster } from "react-hot-toast";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://profolio.saamio.com"),
  title: "Profolio — Modern Developer & Student Portfolio Showcase",
  description: "Build, showcase, and share your animated CV & professional portfolio with recruiters and peers.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "Profolio — Modern Developer & Student Portfolio Showcase",
    description: "Build, showcase, and share your animated CV & professional portfolio.",
    url: "https://profolio.saamio.com",
    siteName: "Profolio.",
    images: [
      {
        url: "/icon-512.png",
        width: 512,
        height: 512,
        alt: "Profolio Logo",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Profolio — Modern Developer & Student Portfolio Showcase",
    description: "Build, showcase, and share your animated CV & professional portfolio.",
    images: ["/icon-512.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${montserrat.variable} ${geistMono.variable} h-full antialiased font-sans`}
    >
      <body className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-200 font-sans font-bold overflow-x-hidden">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <Toaster position="top-right" />
            <Navbar />
            <main className="flex-1 flex flex-col w-full max-w-full overflow-x-hidden">{children}</main>
            <Footer />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
