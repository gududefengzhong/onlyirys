'use client';

import { Heart, Github, Twitter, ExternalLink, FileText, Search, Globe, Zap } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-gradient-to-b from-black/20 to-black/40 backdrop-blur-sm">
      <div className="container mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* 品牌信息 */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center">
                <Heart className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-white">OnlyIrys</h3>
            </div>
            <p className="text-white/70 text-sm leading-relaxed">
              The decentralized dating platform built on Irys Network. Where love meets blockchain technology 💕
            </p>
            <div className="flex items-center gap-2 text-xs text-white/50">
              <Zap className="h-3 w-3" />
              <span>Powered by Irys Network</span>
            </div>
          </div>

          {/* Irys 生态 */}
          <div className="space-y-4">
            <h4 className="text-white font-semibold">Irys Ecosystem</h4>
            <div className="space-y-3">
              <a
                href="https://irys.xyz"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-white/70 hover:text-white transition-colors group"
              >
                <Globe className="h-4 w-4" />
                <span className="text-sm">Irys Website</span>
                <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
              </a>
              <a
                href="https://docs.irys.xyz"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-white/70 hover:text-white transition-colors group"
              >
                <FileText className="h-4 w-4" />
                <span className="text-sm">Documentation</span>
                <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
              </a>
              <a
                href="https://testnet-explorer.irys.xyz"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-white/70 hover:text-white transition-colors group"
              >
                <Search className="h-4 w-4" />
                <span className="text-sm">Block Explorer</span>
                <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
              </a>
            </div>
          </div>

          {/* 开发者 */}
          <div className="space-y-4">
            <h4 className="text-white font-semibold">Developer</h4>
            <div className="space-y-3">
              <a
                href="https://x.com/rochestor_mu"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-white/70 hover:text-white transition-colors group"
              >
                <Twitter className="h-4 w-4" />
                <span className="text-sm">@rochestor_mu</span>
                <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
              </a>
              <a
                href="https://github.com/gududefengzhong"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-white/70 hover:text-white transition-colors group"
              >
                <Github className="h-4 w-4" />
                <span className="text-sm">GitHub</span>
                <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
              </a>
            </div>
          </div>

          {/* 技术特性 */}
          <div className="space-y-4">
            <h4 className="text-white font-semibold">Features</h4>
            <div className="space-y-2 text-sm text-white/70">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                <span>Permanent Storage</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                <span>Decentralized</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                <span>Blockchain Verified</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-pink-500"></div>
                <span>Privacy Protected</span>
              </div>
            </div>
          </div>
        </div>

        {/* 底部信息 */}
        <div className="pt-8 border-t border-white/10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-white/50 text-sm">
              <span>Built with</span>
              <Heart className="h-4 w-4 text-pink-500 animate-pulse" />
              <span>for the Irys Community</span>
            </div>
            <div className="text-white/40 text-sm">
              © 2025 OnlyIrys. All data stored on Irys Network.
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
