'use client';

import { useState, useEffect } from 'react';
import { useAccount, useBalance } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { LoadingSpinner } from './ui/loading';
import { Wallet, Copy, ExternalLink, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';

export function WalletPanel() {
  const { address, isConnected } = useAccount();
  const { data: balance, isLoading: balanceLoading } = useBalance({
    address: address,
  });
  
  const [showFullAddress, setShowFullAddress] = useState(false);

  // Copy address to clipboard
  const copyAddress = async () => {
    if (!address) return;

    try {
      await navigator.clipboard.writeText(address);
      toast.success('Address copied to clipboard');
    } catch (err) {
      toast.error('Copy failed');
    }
  };

  // Format address display
  const formatAddress = (addr: string) => {
    if (showFullAddress) return addr;
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  // View on block explorer
  const viewOnExplorer = () => {
    if (!address) return;
    const url = `https://etherscan.io/address/${address}`;
    window.open(url, '_blank');
  };

  if (!isConnected) {
    return (
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Wallet Connection
          </CardTitle>
          <CardDescription className="text-gray-400">
            Connect your wallet to start using OnlyIrys
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-4 py-6">
            <div className="w-16 h-16 rounded-full bg-gray-700 flex items-center justify-center">
              <Wallet className="h-8 w-8 text-gray-400" />
            </div>
            <p className="text-gray-400 text-center">
              Please connect wallet to use all features
            </p>
            <ConnectButton />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gray-800 border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Wallet className="h-5 w-5" />
          Wallet Info
        </CardTitle>
        <CardDescription className="text-gray-400">
          Manage your wallet information
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Wallet Address */}
        <div className="p-3 rounded-lg bg-gray-700/50 border border-gray-600">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Wallet Address</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowFullAddress(!showFullAddress)}
                className="p-1 hover:bg-gray-600 rounded text-gray-400 hover:text-white transition-colors"
                title={showFullAddress ? 'Hide full address' : 'Show full address'}
              >
                {showFullAddress ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
              <button
                onClick={copyAddress}
                className="p-1 hover:bg-gray-600 rounded text-gray-400 hover:text-white transition-colors"
                title="Copy address"
              >
                <Copy className="h-4 w-4" />
              </button>
              <button
                onClick={viewOnExplorer}
                className="p-1 hover:bg-gray-600 rounded text-gray-400 hover:text-white transition-colors"
                title="View on block explorer"
              >
                <ExternalLink className="h-4 w-4" />
              </button>
            </div>
          </div>
          <p className="text-white font-mono text-sm break-all">
            {address && formatAddress(address)}
          </p>
        </div>

        {/* Balance Info */}
        <div className="p-3 rounded-lg bg-gray-700/50 border border-gray-600">
          <div className="flex items-center justify-between">
            <span className="text-gray-400 text-sm">Account Balance</span>
            {balanceLoading && <LoadingSpinner size="sm" />}
          </div>
          <p className="text-white font-bold text-lg">
            {balance ? `${parseFloat(balance.formatted).toFixed(4)} ${balance.symbol}` : '0.0000 ETH'}
          </p>
        </div>



        {/* Connect Button */}
        <div className="pt-2">
          <ConnectButton />
        </div>
      </CardContent>
    </Card>
  );
}
