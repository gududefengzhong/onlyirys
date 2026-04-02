'use client';

import Link from "next/link";
import { ConnectButton } from "@rainbow-me/rainbowkit";

export function TopNav() {
  return (
    <header className="flex items-center justify-between rounded-3xl border border-white/10 bg-black/40 px-6 py-4">
      <div className="flex items-center gap-8">
        <div className="flex items-center gap-3 text-sm text-white/80">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold text-white hover:text-pink-200 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center">
              <span className="text-white text-lg">💖</span>
            </div>
            <span className="bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
              Date With Me
            </span>
          </Link>
        </div>

        <nav className="flex items-center gap-6">
          <Link href="/dashboard" className="text-white/70 hover:text-white transition-colors text-sm font-medium">
            Dashboard
          </Link>
          <Link href="/profile" className="text-white/70 hover:text-white transition-colors text-sm font-medium">
            Create Profile
          </Link>
          <Link href="/profile/view" className="text-white/70 hover:text-white transition-colors text-sm font-medium">
            My Profile
          </Link>
          <Link href="/explore" className="text-white/70 hover:text-white transition-colors text-sm font-medium">
            Explore
          </Link>
        </nav>
      </div>

      <ConnectButton accountStatus="address" showBalance={false} chainStatus="icon" />
    </header>
  );
}
