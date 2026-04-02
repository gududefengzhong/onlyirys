/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Server Actions are now enabled by default in Next.js 14
  // experimental: {
  //   serverActions: true
  // }
  eslint: {
    // 在生产构建时忽略 ESLint 错误
    ignoreDuringBuilds: true,
  },
  typescript: {
    // 在生产构建时忽略 TypeScript 错误
    ignoreBuildErrors: true,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https: blob:",
              "font-src 'self' data:",
              "connect-src 'self' https://*.walletconnect.com https://*.walletconnect.org https://*.walletlink.org https://*.coinbase.com wss://*.walletconnect.com wss://*.walletconnect.org wss://*.walletlink.org https://testnet-rpc.irys.xyz https://*.irys.xyz https://gateway.irys.xyz https://rpc.walletconnect.com https://rpc.walletconnect.org",
              "frame-src 'self' https://*.walletconnect.com https://*.walletconnect.org https://*.walletlink.org https://*.coinbase.com",
              "worker-src 'self' blob:",
            ].join('; ')
          }
        ]
      }
    ];
  },
};

module.exports = nextConfig;
