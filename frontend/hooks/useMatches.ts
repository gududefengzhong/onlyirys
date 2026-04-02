'use client';

import { useState, useCallback, useEffect } from 'react';
import { useAccount } from 'wagmi';

interface MatchedEvent {
  userA: `0x${string}`;
  userB: `0x${string}`;
  latestAmount: string;
  transactionHash: string;
  blockNumber: string;
}

interface LikePaidEvent {
  liker: `0x${string}`;
  creator: `0x${string}`;
  amount: string;
  amountFormatted: string;
  platformFee: string;
  platformFeeFormatted: string;
  rewardShare: string;
  rewardShareFormatted: string;
  transactionHash: string;
  blockNumber: string;
  timestamp: number;
}

interface UseMatchesReturn {
  matches: MatchedEvent[];
  loading: boolean;
  error: string | null;
  refreshMatches: () => Promise<void>;
}

interface UseLikesReturn {
  likes: LikePaidEvent[];
  loading: boolean;
  error: string | null;
  refreshLikes: () => Promise<void>;
}

/**
 * 获取用户的匹配记录
 */
export function useMatches(): UseMatchesReturn {
  const { address } = useAccount();
  const [matches, setMatches] = useState<MatchedEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshMatches = useCallback(async () => {
    if (!address) {
      setMatches([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/matches?user=${address}`);
      if (!response.ok) {
        throw new Error('Failed to fetch matches');
      }

      const data = await response.json();
      setMatches(data.matches || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load matches';
      setError(errorMessage);
      console.error('Error loading matches:', err);
    } finally {
      setLoading(false);
    }
  }, [address]);

  useEffect(() => {
    refreshMatches();
  }, [refreshMatches]);

  return {
    matches,
    loading,
    error,
    refreshMatches
  };
}

/**
 * 获取用户的 Like 历史记录
 */
export function useLikes(type: 'sent' | 'received' | 'all' = 'all', limit: number = 50): UseLikesReturn {
  const { address } = useAccount();
  const [likes, setLikes] = useState<LikePaidEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshLikes = useCallback(async () => {
    if (!address) {
      setLikes([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        user: address,
        type,
        limit: limit.toString()
      });

      const response = await fetch(`/api/likes?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch likes');
      }

      const data = await response.json();
      setLikes(data.likes || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load likes';
      setError(errorMessage);
      console.error('Error loading likes:', err);
    } finally {
      setLoading(false);
    }
  }, [address, type, limit]);

  useEffect(() => {
    refreshLikes();
  }, [refreshLikes]);

  return {
    likes,
    loading,
    error,
    refreshLikes
  };
}
