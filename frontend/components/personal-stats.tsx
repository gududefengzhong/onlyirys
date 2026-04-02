'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { Card, CardHeader } from './ui';
import { Heart, Users, MessageCircle, Trophy, TrendingUp } from 'lucide-react';

interface PersonalStats {
  sentLikes: number;
  receivedLikes: number;
  matches: number;
  profileViews: number;
  joinDate: string;
}

export function PersonalStats() {
  const { address, isConnected } = useAccount();
  const [stats, setStats] = useState<PersonalStats | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isConnected && address) {
      fetchPersonalStats();
    }
  }, [isConnected, address]);

  const fetchPersonalStats = async () => {
    if (!address) return;

    setLoading(true);
    try {
      // Fetch various statistics in parallel with caching for better performance
      const [likesResponse, matchesResponse] = await Promise.all([
        fetch(`/api/likes?user=${address}&type=all&limit=100`, {
          next: { revalidate: 60 } // 1 minute cache
        }),
        fetch(`/api/matches?user=${address}`, {
          next: { revalidate: 60 } // 1 minute cache
        })
      ]);

      let sentLikes = 0;
      let receivedLikes = 0;
      let matches = 0;

      // Process likes data
      if (likesResponse.ok) {
        const likesData = await likesResponse.json();
        const likes = likesData.likes || [];

        sentLikes = likes.filter((like: any) =>
          like.liker.toLowerCase() === address.toLowerCase()
        ).length;

        receivedLikes = likes.filter((like: any) =>
          like.creator.toLowerCase() === address.toLowerCase()
        ).length;
      }

      // Process matches data
      if (matchesResponse.ok) {
        const matchesData = await matchesResponse.json();
        matches = matchesData.matches?.length || 0;
      }

      setStats({
        sentLikes,
        receivedLikes,
        matches,
        profileViews: 0, // Temporarily set to 0, can be implemented later
        joinDate: new Date().toLocaleDateString('en-US') // Temporarily use current date
      });

    } catch (error) {
      console.error('[PersonalStats] Failed to fetch stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isConnected) {
    return null;
  }

  if (loading) {
    return (
      <Card>
        <CardHeader
          title="Personal Stats"
          description="Loading statistics..."
          icon={<Trophy className="h-6 w-6" />}
        />
        <div className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-16 bg-white/10 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </Card>
    );
  }

  if (!stats) {
    return (
      <Card>
        <CardHeader
          title="Personal Stats"
          description="No statistics available"
          icon={<Trophy className="h-6 w-6" />}
        />
      </Card>
    );
  }

  const statItems = [
    {
      label: 'Likes Sent',
      value: stats.sentLikes,
      icon: <Heart className="h-5 w-5 text-pink-400" />,
      color: 'text-pink-400'
    },
    {
      label: 'Likes Received',
      value: stats.receivedLikes,
      icon: <Heart className="h-5 w-5 text-red-400" />,
      color: 'text-red-400'
    },
    {
      label: 'Matches',
      value: stats.matches,
      icon: <Users className="h-5 w-5 text-green-400" />,
      color: 'text-green-400'
    },
    {
      label: 'Profile Views',
      value: stats.profileViews,
      icon: <TrendingUp className="h-5 w-5 text-blue-400" />,
      color: 'text-blue-400'
    }
  ];

  return (
    <Card>
      <CardHeader
        title="Personal Stats"
        description="Your activity data overview"
        icon={<Trophy className="h-6 w-6" />}
      />

      <div className="p-6 space-y-6">
        {/* Statistics Grid */}
        <div className="grid grid-cols-2 gap-4">
          {statItems.map((item, index) => (
            <div
              key={index}
              className="bg-black/20 rounded-lg p-4 border border-white/10"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-white/70">{item.label}</span>
                {item.icon}
              </div>
              <div className={`text-2xl font-bold ${item.color}`}>
                {item.value}
              </div>
            </div>
          ))}
        </div>

        {/* Join Date */}
        <div className="pt-4 border-t border-white/10">
          <div className="flex items-center gap-2 text-sm text-white/60">
            <MessageCircle className="h-4 w-4" />
            <span>Joined: {stats.joinDate}</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
