import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  icons: {
    icon: '/favicon.svg',
  },
  title: "DeadBy.ai — When Will AI Take Your Job?",
  description: "Enter your job title. Get your AI replacement countdown. Dark humor included.",
  viewport: "width=device-width, initial-scale=1, maximum-scale=1",
  openGraph: {
    title: "DeadBy.ai — When Will AI Take Your Job?",
    description: "Enter your job title. Get your AI replacement countdown.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "DeadBy.ai — When Will AI Take Your Job?",
    description: "Enter your job title. Get your AI replacement countdown.",
  },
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
