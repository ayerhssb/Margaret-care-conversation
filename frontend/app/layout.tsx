import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Margaret – A Conversation in Care",
  description:
    "A person-centred care communication simulation for healthcare students.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#faf7f2] text-[#2c302e] antialiased selection:bg-[#4f6f5c]/20">
        {children}
      </body>
    </html>
  );
}
