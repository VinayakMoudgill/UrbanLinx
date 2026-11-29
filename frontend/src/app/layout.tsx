import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import ChatWidget from "@/components/ChatWidget";

export const metadata: Metadata = {
  title: "UrbanLinx - Local Services Marketplace",
  description: "Connecting customers with trusted local vendors and service providers.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Navbar />
          <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
          <footer className="mt-16 border-t border-slate-200 py-6 text-center text-xs text-slate-400">
            UrbanLinx · Team Sentinels · TIET
          </footer>
          <ChatWidget />
        </AuthProvider>
      </body>
    </html>
  );
}
