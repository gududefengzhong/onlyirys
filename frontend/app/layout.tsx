import "../styles/globals.css";
import type { Metadata } from "next";
import { Providers } from "../components/providers";
import { Footer } from "../components/footer";

export const metadata: Metadata = {
  title: "OnlyIrys - Decentralized Dating on Blockchain",
  description: "Find your perfect match on the blockchain. OnlyIrys is the revolutionary decentralized dating platform built on Irys Network. Where love meets technology 💕",
  keywords: "decentralized dating, blockchain dating, Irys, Web3, love, dating platform, crypto dating, blockchain romance",
  authors: [{ name: "rochestor", url: "https://x.com/rochestor_mu" }],
  openGraph: {
    title: "OnlyIrys - Decentralized Dating on Blockchain",
    description: "Find your perfect match on the blockchain. Where love meets technology 💕",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "OnlyIrys - Decentralized Dating on Blockchain",
    description: "Find your perfect match on the blockchain. Where love meets technology 💕",
    creator: "@rochestor_mu",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen text-zinc-50 antialiased">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
