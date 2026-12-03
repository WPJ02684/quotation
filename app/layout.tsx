import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "報價單",
  description: "建言人力派遣報價單",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
