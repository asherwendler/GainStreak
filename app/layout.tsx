import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import TimezoneSync from "@/components/TimezoneSync";
import BottomNav from "@/components/BottomNav";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GainStreak",
  description: "Track macros and workouts, gain weight, and keep your streak alive.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={nunito.variable}>
      <body>
        <TimezoneSync />
        {children}
        <footer className="site-footer">Made for MIS325</footer>
        <BottomNav />
      </body>
    </html>
  );
}
