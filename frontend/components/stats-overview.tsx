'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { LoadingSpinner } from './ui/loading';
import { ErrorState } from './ui/error-state';
import { Heart, Users, MessageCircle, Trophy, TrendingUp, TrendingDown } from 'lucide-react';

interface StatsData {
  totalUsers: number;
  totalHearts: number;
  totalMatches: number;
  totalMessages: number;
  dailyActive: number;
  weeklyGrowth: number;
}

export function StatsOverview() {
  const { isConnected } = useAccount();
  const [stats, setStats] = useState<StatsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/dashboard-stats', {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      setStats({
        totalUsers: data.totalUsers || 0,
        totalHearts: data.totalHearts || 0,
        totalMatches: data.totalMatches || 0,
        totalMessages: data.totalMessages || 0,
        dailyActive: data.dailyActive || 0,
        weeklyGrowth: data.weeklyGrowth || 0
      });
    } catch (err: any) {
      console.error('[StatsOverview] Failed to fetch stats:', err);
      setError(err.message || 'Failed to fetch statistics');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Statistics Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">数据概览</CardTitle>
        </CardHeader>
        <CardContent>
          <ErrorState
            message={error}
            onRetry={fetchStats}
            variant="inline"
          />
        </CardContent>
      </Card>
    );
  }

  if (!stats) {
    return null;
  }

  const statItems = [
    {
      icon: <Users className="h-6 w-6" />,
      label: 'Total Users',
      value: stats.totalUsers.toLocaleString(),
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/20'
    },
    {
      icon: <Heart className="h-6 w-6" />,
      label: 'Total Likes',
      value: stats.totalHearts.toLocaleString(),
      color: 'text-pink-400',
      bgColor: 'bg-pink-500/10',
      borderColor: 'border-pink-500/20'
    },
    {
      icon: <Trophy className="h-6 w-6" />,
      label: 'Matches',
      value: stats.totalMatches.toLocaleString(),
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500/10',
      borderColor: 'border-yellow-500/20'
    },
    {
      icon: <MessageCircle className="h-6 w-6" />,
      label: 'Messages',
      value: stats.totalMessages.toLocaleString(),
      color: 'text-green-400',
      bgColor: 'bg-green-500/10',
      borderColor: 'border-green-500/20'
    }
  ];

  return (
    <Card className="bg-gray-800 border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Trophy className="h-5 w-5 text-yellow-400" />
          Statistics Overview
        </CardTitle>
        <CardDescription className="text-gray-400">
          OnlyIrys platform overall statistics
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Main Statistics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statItems.map((item, index) => (
            <div
              key={index}
              className={`p-4 rounded-lg border ${item.bgColor} ${item.borderColor}`}
            >
              <div className={`flex items-center gap-2 mb-2 ${item.color}`}>
                {item.icon}
              </div>
              <div className="text-2xl font-bold text-white mb-1">
                {item.value}
              </div>
              <div className="text-xs text-gray-400">
                {item.label}
              </div>
            </div>
          ))}
        </div>

        {/* Activity and Growth */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Daily Active Users */}
          <div className="p-4 rounded-lg bg-purple-500/10 border border-purple-500/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-400 text-sm font-medium">Daily Active</p>
                <p className="text-2xl font-bold text-white">
                  {stats.dailyActive}
                </p>
              </div>
              <div className="text-purple-400">
                <Users className="h-8 w-8" />
              </div>
            </div>
          </div>

          {/* Weekly Growth */}
          <div className="p-4 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-indigo-400 text-sm font-medium">Weekly Growth</p>
                <div className="flex items-center gap-2">
                  <p className="text-2xl font-bold text-white">
                    {Math.abs(stats.weeklyGrowth).toFixed(1)}%
                  </p>
                  {stats.weeklyGrowth >= 0 ? (
                    <TrendingUp className="h-5 w-5 text-green-400" />
                  ) : (
                    <TrendingDown className="h-5 w-5 text-red-400" />
                  )}
                </div>
              </div>
              <div className="text-indigo-400">
                <TrendingUp className="h-8 w-8" />
              </div>
            </div>
          </div>
        </div>

        {/* Refresh Button */}
        <button
          onClick={fetchStats}
          disabled={isLoading}
          className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-lg transition-colors text-sm"
        >
          {isLoading ? 'Refreshing...' : 'Refresh Data'}
        </button>
      </CardContent>
    </Card>
  );
}
