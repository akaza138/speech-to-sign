import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "V Creation | Real-time Speech to Sign Language",
  description: "Real-time voice to Indian Sign Language translation using realistic 3D avatars",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
