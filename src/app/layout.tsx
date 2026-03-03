import type { Metadata } from "next";
import { DashboardNav } from "@/components/dashboard-nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Engineering Dashboard — DORA / PR / Copilot",
  description: "POC dashboard showing AI (GitHub Copilot) impact on engineering efficiency",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="h-screen bg-[#f5f7f5] antialiased">
        <DashboardNav />
        <main className="h-[calc(100vh-46px)] px-5 py-3 2xl:px-8 max-w-[1920px] mx-auto">{children}</main>
      </body>
    </html>
  );
}
