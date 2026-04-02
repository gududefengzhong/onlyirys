import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { irysTestnet } from "./chain";

// WalletConnect Project ID from https://cloud.walletconnect.com/
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_ID || "54ad508ec0871e8504de5428b9f33a4b";

if (typeof window !== 'undefined') {
  console.log('[Wallet] WalletConnect Project ID:', projectId);
  console.log('[Wallet] Environment:', process.env.NODE_ENV);
}

export const wagmiConfig = getDefaultConfig({
  appName: "OnlyIrys",
  projectId,
  chains: [irysTestnet],
  ssr: true,
});
