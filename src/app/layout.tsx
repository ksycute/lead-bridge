import type { Metadata } from "next";
import { Suspense } from "react";
import { DemoBanner } from "@/components/DemoBanner";
import { Sidebar } from "@/components/Sidebar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lead Bridge",
  description: "AI 인맥 기록",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex h-screen overflow-hidden font-sans">
        <Sidebar />
        <main className="flex-1 overflow-y-auto">
          <Suspense fallback={null}>
            <DemoBanner />
          </Suspense>
          {children}
        </main>
      </body>
    </html>
  );
}
