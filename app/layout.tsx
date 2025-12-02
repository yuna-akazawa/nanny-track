import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NannyTrack",
  description: "Childcare management app for tracking nanny hours, time off, and pay",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-gray-50 min-h-screen`}
      >
        <nav className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex justify-between h-16">
              <div className="flex items-center">
                <Link href="/" className="text-xl font-bold text-blue-600">
                  NannyTrack
                </Link>
              </div>
              <div className="flex items-center space-x-6">
                <Link href="/" className="text-gray-700 hover:text-blue-600">
                  Dashboard
                </Link>
                <Link href="/hours" className="text-gray-700 hover:text-blue-600">
                  Hours
                </Link>
                <Link href="/calendar" className="text-gray-700 hover:text-blue-600">
                  Calendar
                </Link>
                <Link href="/time-off" className="text-gray-700 hover:text-blue-600">
                  Time Off
                </Link>
                <Link href="/school-schedule" className="text-gray-700 hover:text-blue-600">
                  School
                </Link>
                <Link href="/summary" className="text-gray-700 hover:text-blue-600">
                  Summary
                </Link>
                <Link href="/settings" className="text-gray-700 hover:text-blue-600">
                  Settings
                </Link>
              </div>
            </div>
          </div>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
