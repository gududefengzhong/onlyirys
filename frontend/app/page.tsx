import Link from "next/link";
import { Hero } from "@/components/hero";
import { TopNav } from "@/components/top-nav";
import { Footer } from "@/components/footer";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 py-12">
        <TopNav />
        <Hero />
        {/* 主要功能区域 */}
        <section className="rounded-3xl border border-pink-300/30 bg-gradient-to-br from-pink-400/10 via-purple-400/5 to-rose-400/10 p-12 backdrop-blur-xl shadow-2xl relative overflow-hidden">
          {/* 背景装饰 */}
          <div className="absolute top-4 right-8 text-4xl opacity-20 animate-bounce">💕</div>
          <div className="absolute bottom-6 left-6 text-3xl opacity-15 animate-pulse">✨</div>

          <div className="text-center mb-12 relative z-10">
            <h2 className="text-4xl font-bold text-white mb-4 flex items-center justify-center gap-3">
              <span className="text-5xl animate-bounce">🚀</span>
              Start Your Love Journey
              <span className="text-5xl animate-bounce" style={{animationDelay: '0.5s'}}>💖</span>
            </h2>
            <p className="text-white/80 text-xl font-medium">
              Connect, Match, and Fall in Love on the Blockchain
            </p>
          </div>

        {/* 主要功能入口 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-12">
          <Link
            href="/profile"
            className="group relative p-10 rounded-3xl border border-pink-300/30 bg-gradient-to-br from-pink-400/15 to-purple-500/15 hover:from-pink-400/25 hover:to-purple-500/25 transition-all duration-500 hover:border-pink-400/50 hover:scale-105 hover:shadow-2xl hover:shadow-pink-500/20"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-pink-400/10 to-purple-500/10 rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-500"></div>
            <div className="relative text-center">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center shadow-lg mx-auto mb-6 group-hover:scale-110 transition-transform">
                <span className="text-white text-4xl">👤</span>
              </div>
              <h3 className="text-3xl font-bold text-white mb-4">My Profile</h3>
              <p className="text-white/80 text-lg leading-relaxed mb-6">
                Create your perfect profile, set your price, and manage your connections
              </p>
              <div className="flex items-center justify-center text-pink-300 font-bold text-lg group-hover:text-pink-200">
                <span>Get Started</span>
                <span className="ml-2 transform group-hover:translate-x-2 transition-transform text-2xl">💕</span>
              </div>
            </div>
          </Link>

          <Link
            href="/explore"
            className="group relative p-10 rounded-3xl border border-rose-300/30 bg-gradient-to-br from-rose-400/15 to-pink-500/15 hover:from-rose-400/25 hover:to-pink-500/25 transition-all duration-500 hover:border-rose-400/50 hover:scale-105 hover:shadow-2xl hover:shadow-rose-500/20"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-rose-400/10 to-pink-500/10 rounded-3xl blur-xl group-hover:blur-2xl transition-all duration-500"></div>
            <div className="relative text-center">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-lg mx-auto mb-6 group-hover:scale-110 transition-transform">
                <span className="text-white text-4xl">🔍</span>
              </div>
              <h3 className="text-3xl font-bold text-white mb-4">Explore</h3>
              <p className="text-white/80 text-lg leading-relaxed mb-6">
                Discover amazing people, send likes, and find your soulmate
              </p>
              <div className="flex items-center justify-center text-rose-300 font-bold text-lg group-hover:text-rose-200">
                <span>Start Exploring</span>
                <span className="ml-2 transform group-hover:translate-x-2 transition-transform text-2xl">✨</span>
              </div>
            </div>
          </Link>
        </div>

        {/* 快速开始指南 */}
        <div className="border-t border-pink-300/20 pt-10">
          <h3 className="text-2xl font-bold text-white mb-8 text-center flex items-center justify-center gap-3">
            <span className="text-3xl">🎯</span>
            How It Works
            <span className="text-3xl">💫</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center group">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center text-white text-3xl font-bold mx-auto mb-6 group-hover:scale-110 group-hover:rotate-12 transition-all duration-300 shadow-lg">
                1
              </div>
              <h4 className="text-white font-bold text-xl mb-3">Connect Wallet</h4>
              <p className="text-white/70 text-base">Connect your Web3 wallet and join the decentralized love network</p>
            </div>
            <div className="text-center group">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center text-white text-3xl font-bold mx-auto mb-6 group-hover:scale-110 group-hover:rotate-12 transition-all duration-300 shadow-lg" style={{animationDelay: '0.2s'}}>
                2
              </div>
              <h4 className="text-white font-bold text-xl mb-3">Create Profile</h4>
              <p className="text-white/70 text-base">Set up your profile, upload photos, and set your connection price</p>
            </div>
            <div className="text-center group">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-rose-500 to-purple-600 flex items-center justify-center text-white text-3xl font-bold mx-auto mb-6 group-hover:scale-110 group-hover:rotate-12 transition-all duration-300 shadow-lg" style={{animationDelay: '0.4s'}}>
                3
              </div>
              <h4 className="text-white font-bold text-xl mb-3">Find Love</h4>
              <p className="text-white/70 text-base">Explore profiles, send likes, and start meaningful conversations</p>
            </div>
          </div>
        </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
