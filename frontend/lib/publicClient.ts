import { createPublicClient, http } from "viem";
import { irysTestnet } from "./chain";

const rpcUrl = process.env.IRYS_RPC_URL ?? process.env.NEXT_PUBLIC_IRYS_RPC_URL ?? irysTestnet.rpcUrls.default?.http?.[0];

export const publicClient = createPublicClient({
  chain: irysTestnet,
  transport: http(rpcUrl)
});
