import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import TimezoneSync from "@/components/TimezoneSync";
import BottomNav from "@/components/BottomNav";
import ServiceWorkerSetup from "@/components/ServiceWorkerSetup";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GainStreak",
  description: "Track macros and workouts, gain weight, and keep your streak alive.",
  applicationName: "GainStreak",
  appleWebApp: { capable: true, title: "GainStreak", statusBarStyle: "default" },
};

// viewportFit "cover" lets globals.css keep content clear of the notch and home bar.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f7f2",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={nunito.variable}>
      <body>
        <TimezoneSync />
        <ServiceWorkerSetup />
        {children}
        <footer className="site-footer">Made for MIS325</footer>
        <BottomNav />
      </body>
    </html>
  );
}
