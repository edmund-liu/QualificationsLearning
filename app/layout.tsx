import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Employee — Digital Human Avatar",
  description:
    "A configurable digital AI employee with a talking 3D avatar, voice conversation, kiosk mode and an admin panel.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="h-full bg-slate-950 text-slate-100">{children}</body>
    </html>
  );
}
