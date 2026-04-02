export function Hero() {
  return (
    <section className="relative rounded-3xl border border-pink-300/30 bg-gradient-to-br from-pink-400/20 via-purple-400/15 to-rose-400/20 p-12 shadow-2xl shadow-pink-500/30 overflow-hidden">
      {/* 浮动装饰元素 */}
      <div className="absolute inset-0 overflow-hidden rounded-3xl">
        <div className="absolute top-8 right-12 text-6xl animate-bounce opacity-20">💕</div>
        <div className="absolute top-20 left-16 text-4xl animate-pulse opacity-15">✨</div>
        <div className="absolute bottom-16 right-20 text-5xl animate-bounce opacity-20" style={{animationDelay: '1s'}}>💖</div>
        <div className="absolute bottom-8 left-8 text-3xl animate-pulse opacity-15" style={{animationDelay: '2s'}}>🌟</div>
        <div className="absolute top-1/2 left-1/4 text-2xl animate-bounce opacity-10" style={{animationDelay: '0.5s'}}>💫</div>
        <div className="absolute top-1/3 right-1/3 text-3xl animate-pulse opacity-10" style={{animationDelay: '1.5s'}}>🦋</div>
      </div>

      <div className="relative z-10 text-center">
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center shadow-lg animate-pulse">
            <span className="text-white text-3xl">💖</span>
          </div>
          <p className="text-lg uppercase tracking-wide text-pink-200 font-bold">OnlyIrys</p>
        </div>

        <h1 className="text-6xl md:text-7xl font-extrabold leading-tight mb-8">
          <span className="bg-gradient-to-r from-pink-300 via-purple-300 to-rose-300 bg-clip-text text-transparent block mb-2">
            Find Your
          </span>
          <span className="bg-gradient-to-r from-yellow-300 via-pink-300 to-purple-300 bg-clip-text text-transparent">
            Perfect Match
          </span>
        </h1>

        <p className="max-w-4xl mx-auto text-xl text-white/90 leading-relaxed mb-10 font-medium">
          💕 <span className="text-pink-300 font-bold">Love meets blockchain</span> - Where every connection is valuable and every moment is forever 💕
          <br />
          <span className="text-lg text-white/80 mt-4 block">
            Powered by Irys Network • Decentralized • Permanent • Secure
          </span>
        </p>

        <div className="flex flex-wrap justify-center gap-6 text-base">
          <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-gradient-to-r from-pink-500/20 to-purple-500/20 border border-pink-300/30 backdrop-blur-sm">
            <span className="text-2xl">🔒</span>
            <span className="text-white font-semibold">Privacy First</span>
          </div>
          <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-300/30 backdrop-blur-sm">
            <span className="text-2xl">⚡</span>
            <span className="text-white font-semibold">Instant Matching</span>
          </div>
          <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-gradient-to-r from-rose-500/20 to-pink-500/20 border border-rose-300/30 backdrop-blur-sm">
            <span className="text-2xl">💎</span>
            <span className="text-white font-semibold">Forever Stored</span>
          </div>
        </div>
      </div>
    </section>
  );
}
