import type { Metadata, Viewport } from "next";
import { MotionProvider } from "@/components/MotionPrimitives";
import { SplashIntro } from "@/components/SplashIntro";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#6A1B9A",
};

export const metadata: Metadata = {
  title: "Twiggy Genie — AI Food Ordering",
  description: "Order food from any AI assistant over MCP",
  icons: { icon: "/logo.jpg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Red+Hat+Mono:wght@400;500;600&family=Wix+Madefor+Display:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-background text-primary-text font-sans antialiased">
        <MotionProvider>
          <SplashIntro />
          {children}
        </MotionProvider>
      </body>
    </html>
  );
}
