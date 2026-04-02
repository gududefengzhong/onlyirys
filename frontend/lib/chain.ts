import { defineChain } from "viem";

export const irysTestnet = defineChain({
  id: 1270,
  name: "IRYS Testnet",
  nativeCurrency: {
    decimals: 18,
    name: "IRYS",
    symbol: "IRYS"
  },
  rpcUrls: {
    default: {
      http: ["https://testnet-rpc.irys.xyz/v1/execution-rpc"]
    }
  },
  blockExplorers: {
    default: {
      name: "IRYS Explorer",
      url: "https://testnet-explorer.irys.xyz"
    }
  },
  testnet: true
});
