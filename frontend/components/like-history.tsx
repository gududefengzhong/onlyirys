'use client';

import { useState } from 'react';
import { Heart, ArrowUpRight, ArrowDownLeft, RefreshCw, ExternalLink, User, Eye, ChevronDown, ChevronUp } from 'lucide-react';
import { useAccount } from 'wagmi';
import { useLikes } from '../hooks/useMatches';
import { useUserProfile, formatGender, formatEducation } from '../hooks/useUserProfile';
import { Button, LoadingSpinner, ErrorState, EmptyState, Card, CardHeader } from './ui';
import { UserDetailCard } from './user-detail-card';
import Link from 'next/link';

type LikeType = 'all' | 'sent' | 'received';

interface LikeHistoryProps {
  defaultType?: LikeType;
  limit?: number;
}

function LikeItem({
  like,
  currentUser,
  type
}: {
  like: any;
  currentUser: `0x${string}`;
  type: 'sent' | 'received';
}) {
  const otherUser = type === 'sent' ? like.creator : like.liker;
  const { profile, loading, error } = useUserProfile(otherUser);
  const [showDetails, setShowDetails] = useState(false);

  const isSent = type === 'sent';
  const IconComponent = isSent ? ArrowUpRight : ArrowDownLeft;
  const iconColor = isSent ? 'text-red-400' : 'text-green-400';
  const bgColor = isSent ? 'bg-red-500/10' : 'bg-green-500/10';

  // Display name: prefer displayName from profile, otherwise use shortened address
  const displayName = profile?.displayName || `${otherUser.slice(0, 6)}...${otherUser.slice(-4)}`;

  return (
    <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-black/20 to-black/40 backdrop-blur-sm overflow-hidden hover:border-pink-500/30 transition-all duration-300">
      {/* Main Content */}
      <div className="p-5">
        <div className="flex items-start gap-4">
          {/* User Avatar - with romantic border */}
          <div className="flex-shrink-0 relative">
            {profile?.avatar ? (
              <div className="relative">
                <img
                  src={profile.avatar}
                  alt={displayName}
                  className="w-14 h-14 rounded-full object-cover border-2 border-gradient-to-r from-pink-400 to-purple-400"
                />
                <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 flex items-center justify-center">
                  <IconComponent className="h-3 w-3 text-white" />
                </div>
              </div>
            ) : (
              <div className="relative">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-pink-500/20 to-purple-500/20 flex items-center justify-center border-2 border-pink-400/30">
                  <User className="h-7 w-7 text-pink-300" />
                </div>
                <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 flex items-center justify-center">
                  <IconComponent className="h-3 w-3 text-white" />
                </div>
              </div>
            )}
          </div>

          {/* User Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <h3 className="font-semibold text-white truncate text-lg">
                {isSent ? '💕 Sent to' : '💖 Received from'} {displayName}
              </h3>
            </div>

            {/* User Details */}
            {profile && !loading && (
              <div className="text-xs text-white/60 space-y-1">
                {profile.age && profile.gender && (
                  <div>{formatGender(profile.gender)} · {profile.age} years old</div>
                )}
                {profile.occupation && (
                  <div>Occupation: {profile.occupation}</div>
                )}
                {profile.tagline && (
                  <div className="italic">"{profile.tagline}"</div>
                )}
              </div>
            )}

            {loading && (
              <div className="text-xs text-white/40">Loading user info...</div>
            )}

            {/* Amount Display - romantic design */}
            <div className="flex items-center gap-2 mt-3">
              <span className="text-sm text-white/70">
                {isSent ? '💝 Paid' : '🎁 Earned'}:
              </span>
              <span className="text-lg font-bold bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
                {like.amountFormatted} IRYS
              </span>
            </div>
          </div>

          {/* Action Buttons - romantic design */}
          <div className="flex gap-2 flex-shrink-0">
            {/* Expand Details Button */}
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="p-2 rounded-full bg-white/5 border border-pink-400/30 text-pink-300 hover:text-pink-200 hover:border-pink-400/50 hover:bg-pink-500/10 transition-all duration-200"
              title={showDetails ? "Collapse details" : "Expand details"}
            >
              {showDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {/* View User Details Button */}
            <Link
              href={`/explore?user=${otherUser}`}
              className="p-2 rounded-full bg-white/5 border border-purple-400/30 text-purple-300 hover:text-purple-200 hover:border-purple-400/50 hover:bg-purple-500/10 transition-all duration-200"
              title="View user details"
            >
              <Eye className="h-4 w-4" />
            </Link>

            {/* Block Explorer Link */}
            <a
              href={`https://testnet-explorer.irys.xyz/tx/${like.transactionHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-full bg-white/5 border border-blue-400/30 text-blue-300 hover:text-blue-200 hover:border-blue-400/50 hover:bg-blue-500/10 transition-all duration-200"
              title="View on block explorer"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>

      {/* Expanded User Details */}
      {showDetails && (
        <div className="border-t border-white/10">
          <UserDetailCard
            userAddress={otherUser}
            onClose={() => setShowDetails(false)}
            className="border-0 bg-transparent"
          />
        </div>
      )}

      {/* Time Info - simplified display */}
      <div className="flex justify-center items-center mt-4 pt-3 border-t border-white/5">
        <div className="flex items-center gap-2 text-sm text-white/70">
          <div className="w-2 h-2 rounded-full bg-pink-400/60"></div>
          <span>
            {like.timestamp ? new Date(like.timestamp * 1000).toLocaleString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            }) : 'Time unknown'}
          </span>
        </div>
      </div>
    </div>
  );
}

function TypeSelector({ 
  value, 
  onChange 
}: { 
  value: LikeType; 
  onChange: (type: LikeType) => void;
}) {
  const options = [
    { value: 'all' as const, label: 'All' },
    { value: 'sent' as const, label: 'Sent' },
    { value: 'received' as const, label: 'Received' }
  ];

  return (
    <div className="flex rounded-lg border border-white/20 bg-black/20 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={`px-3 py-1 text-xs rounded-md transition-colors ${
            value === option.value
              ? 'bg-pink-500 text-white'
              : 'text-white/70 hover:text-white hover:bg-white/10'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function LikeHistory({ defaultType = 'all', limit = 50 }: LikeHistoryProps) {
  const { address } = useAccount();
  const [selectedType, setSelectedType] = useState<LikeType>(defaultType);
  const { likes, loading, error, refreshLikes } = useLikes(selectedType, limit);

  // Handle type change - the hook will automatically refresh when selectedType changes
  const handleTypeChange = (newType: LikeType) => {
    setSelectedType(newType);
  };

  if (!address) {
    return (
      <Card className="flex h-full flex-col">
        <CardHeader
          title="Like History"
          description="Connect wallet to view your like records"
          icon={<Heart className="h-6 w-6" />}
        />
        <EmptyState
          title="Please Connect Wallet"
          description="Connect your wallet to view your like history"
        />
      </Card>
    );
  }

  const renderContent = () => {
    if (loading && likes.length === 0) {
      return (
        <div className="flex items-center justify-center flex-1">
          <LoadingSpinner size="md" />
        </div>
      );
    }

    if (error) {
      return (
        <ErrorState
          title="Failed to Load History"
          message={error}
          onRetry={refreshLikes}
          variant="inline"
        />
      );
    }

    if (likes.length === 0) {
      return (
        <EmptyState
          icon={<Heart className="h-8 w-8" />}
          title="No Like Records"
          description={
            selectedType === 'sent'
              ? 'You haven\'t sent any likes yet'
              : selectedType === 'received'
              ? 'You haven\'t received any likes yet'
              : 'You don\'t have any like records yet'
          }
          variant="dashed"
        />
      );
    }

    return (
      <div className="flex flex-col gap-3 flex-1">
        {likes.map((like) => {
          const isSent = like.liker.toLowerCase() === address.toLowerCase();
          return (
            <LikeItem
              key={like.transactionHash}
              like={like}
              currentUser={address}
              type={isSent ? 'sent' : 'received'}
            />
          );
        })}
      </div>
    );
  };

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="Like History"
        description="All likes you've sent and received"
        icon={<Heart className="h-6 w-6" />}
        action={
          <div className="flex items-center gap-2">
            <TypeSelector value={selectedType} onChange={handleTypeChange} />
            <Button
              variant="ghost"
              size="sm"
              onClick={refreshLikes}
              disabled={loading}
              icon={<RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}
            >
            </Button>
          </div>
        }
      />

      <div className="flex flex-col gap-4 flex-1 min-h-0">
        {renderContent()}
      </div>

      {likes.length > 0 && (
        <div className="pt-4 border-t border-white/10">
          <p className="text-xs text-white/50 text-center">
            Showing {likes.length} {likes.length === 1 ? 'record' : 'records'}
            {likes.length >= limit && ` (max ${limit} records)`}
          </p>
        </div>
      )}
    </Card>
  );
}
