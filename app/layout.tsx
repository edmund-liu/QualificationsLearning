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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="h-full bg-slate-950 text-slate-100">{children}</body>
    </html>
  );
}
