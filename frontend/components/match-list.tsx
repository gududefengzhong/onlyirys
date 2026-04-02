'use client';

import { Heart, RefreshCw, MessageCircle, ExternalLink } from 'lucide-react';
import { useAccount } from 'wagmi';
import { formatEther } from 'viem';
import { useMatches } from '../hooks/useMatches';
import { useUserProfile } from '../hooks/useUserProfile';
import { Button, LoadingSpinner, ErrorState, EmptyState, Card, CardHeader } from './ui';

interface MatchListProps {
  onStartChat?: (otherUser: `0x${string}`) => void;
  layout?: 'vertical' | 'horizontal'; // Layout option
  limit?: number; // Limit display count
}

function MatchItem({
  match,
  currentUser,
  onStartChat,
  compact = false
}: {
  match: any;
  currentUser: `0x${string}`;
  onStartChat?: (otherUser: `0x${string}`) => void;
  compact?: boolean;
}) {
  // Determine the other user
  const otherUser = match.userA.toLowerCase() === currentUser.toLowerCase()
    ? match.userB
    : match.userA;

  const { profile } = useUserProfile(otherUser);
  const displayName = profile?.displayName || `${otherUser.slice(0, 6)}...${otherUser.slice(-4)}`;
  const amountFormatted = formatEther(BigInt(match.latestAmount));

  if (compact) {
    return (
      <div className="p-4 rounded-xl border border-white/10 bg-black/30 h-full">
        <div className="flex flex-col h-full">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center">
              <Heart className="h-4 w-4 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-white text-sm truncate">{displayName}</h3>
              <p className="text-xs text-white/60">
                {amountFormatted} IRYS
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 mt-auto">
            {onStartChat && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onStartChat(otherUser)}
                className="w-full text-xs"
              >
                <MessageCircle className="h-3 w-3 mr-1" />
                Chat
              </Button>
            )}

            <a
              href={`https://testnet-explorer.irys.xyz/tx/${match.transactionHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-white/60 hover:text-white transition-colors text-center"
              title="View on block explorer"
            >
              View TX
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-xl border border-white/10 bg-black/30">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center">
            <Heart className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="font-medium text-white">{displayName}</h3>
            <p className="text-xs text-white/60">
              Match Amount: {amountFormatted} IRYS
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onStartChat && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onStartChat(otherUser)}
              icon={<MessageCircle className="h-4 w-4" />}
            >
              Chat
            </Button>
          )}

          <a
            href={`https://testnet-explorer.irys.xyz/tx/${match.transactionHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-lg border border-white/20 text-white/60 hover:text-white hover:border-white/40 transition-colors"
            title="View on block explorer"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>

      <div className="text-xs text-white/50">
        Block: {match.blockNumber}
      </div>
    </div>
  );
}

export function MatchList({ onStartChat, layout = 'vertical', limit }: MatchListProps) {
  const { address } = useAccount();
  const { matches, loading, error, refreshMatches } = useMatches();

  // Limit display count based on limit prop
  const displayMatches = limit ? matches.slice(0, limit) : matches;

  if (!address) {
    return (
      <Card className="flex h-full flex-col">
        <CardHeader
          title="My Matches"
          description="Connect wallet to view your matches"
          icon={<Heart className="h-6 w-6" />}
        />
        <EmptyState
          title="Please Connect Wallet"
          description="Connect your wallet to view your match records"
        />
      </Card>
    );
  }

  const renderContent = () => {
    if (loading && matches.length === 0) {
      return (
        <div className="flex items-center justify-center flex-1">
          <LoadingSpinner size="md" />
        </div>
      );
    }

    if (error) {
      return (
        <ErrorState
          title="Failed to Load Matches"
          message={error}
          onRetry={refreshMatches}
          variant="inline"
        />
      );
    }

    if (matches.length === 0) {
      return (
        <EmptyState
          icon={<Heart className="h-8 w-8" />}
          title="No Matches Yet"
          description="Go to Explore to find your match. When both users like each other, you'll match!"
          variant="dashed"
        />
      );
    }

    if (layout === 'horizontal') {
      return (
        <div className="flex gap-4 overflow-x-auto pb-2 flex-1">
          {displayMatches.map((match) => (
            <div key={`${match.userA}-${match.userB}-${match.blockNumber}`} className="flex-shrink-0 w-80">
              <MatchItem
                match={match}
                currentUser={address}
                onStartChat={onStartChat}
                compact={true}
              />
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-3 flex-1">
        {displayMatches.map((match) => (
          <MatchItem
            key={`${match.userA}-${match.userB}-${match.blockNumber}`}
            match={match}
            currentUser={address}
            onStartChat={onStartChat}
          />
        ))}
      </div>
    );
  };

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="My Matches"
        description="Match records when both users like each other"
        icon={<Heart className="h-6 w-6" />}
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={refreshMatches}
            disabled={loading}
            icon={<RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}
          >
          </Button>
        }
      />

      <div className="flex flex-col gap-4 flex-1 min-h-0">
        {renderContent()}
      </div>

      {matches.length > 0 && (
        <div className="pt-4 border-t border-white/10">
          <p className="text-xs text-white/50 text-center">
            {matches.length} {matches.length === 1 ? 'match' : 'matches'} total
          </p>
        </div>
      )}
    </Card>
  );
}
