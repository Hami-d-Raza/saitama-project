import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Poppins } from "next/font/google";
import { WorkoutProvider } from "@/context/WorkoutContext";
import { CelebrationModal } from "@/components/CelebrationModal";
import "./globals.css";

const bebasNeue = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bebas",
  display: "swap",
});

const poppins = Poppins({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Saitama Project",
  description:
    "Track 100 push-ups, 100 sit-ups, 100 squats, and a 10 km run daily. Local data in IndexedDB with offline support.",
  manifest: "/manifest.json?v=3",
  applicationName: "Saitama Project",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Saitama Project",
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=3", sizes: "any" },
      { url: "/icons/favicon-16.png?v=3", sizes: "16x16", type: "image/png" },
      { url: "/icons/favicon-32.png?v=3", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png?v=3", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png?v=3", sizes: "512x512", type: "image/png" },
    ],
    shortcut: [{ url: "/favicon.ico?v=3" }],
    apple: [
      {
        url: "/icons/apple-touch-icon.png?v=3",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0a0a0a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${bebasNeue.variable} ${poppins.variable}`}>
      <body className="antialiased bg-[#0a0a0a] text-white selection:bg-[#c8f542] selection:text-[#0a0a0a]">
        <WorkoutProvider>
          {children}
          <CelebrationModal />
        </WorkoutProvider>
      </body>
    </html>
  );
}
