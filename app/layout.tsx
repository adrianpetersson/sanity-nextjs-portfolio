import "./globals.css";

import type { Metadata } from "next";

export const metadata: Metadata = {
  description: "Frontend and UX portfolio of Adrian Petersson",
  title: "Adrian Petersson portfolio",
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
