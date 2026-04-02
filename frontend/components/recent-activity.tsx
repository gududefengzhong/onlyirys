'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { LoadingSpinner } from './ui/loading';
import { EmptyState } from './ui/empty-state';
import { Heart, MessageCircle, Users, Trophy, Clock } from 'lucide-react';

interface ActivityItem {
  id: string;
  type: 'heart_sent' | 'heart_received' | 'match' | 'message' | 'reward';
  title: string;
  description: string;
  timestamp: Date;
  icon: React.ReactNode;
  color: string;
}

export function RecentActivity() {
  const { address, isConnected } = useAccount();
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isConnected && address) {
      fetchActivities();
    }
  }, [isConnected, address]);

  const fetchActivities = async () => {
    setIsLoading(true);

    try {
      // Mock data - should fetch from API in production
      await new Promise(resolve => setTimeout(resolve, 1000));

      const mockActivities: ActivityItem[] = [
        {
          id: '1',
          type: 'heart_received',
          title: 'Like Received',
          description: 'From 0x1234...5678',
          timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
          icon: <Heart className="h-4 w-4" />,
          color: 'text-pink-400'
        },
        {
          id: '2',
          type: 'match',
          title: 'New Match',
          description: 'Matched with 0xabcd...efgh',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
          icon: <Users className="h-4 w-4" />,
          color: 'text-purple-400'
        },
        {
          id: '3',
          type: 'message',
          title: 'New Message',
          description: 'Message from matched user',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4), // 4 hours ago
          icon: <MessageCircle className="h-4 w-4" />,
          color: 'text-green-400'
        },
        {
          id: '4',
          type: 'heart_sent',
          title: 'Like Sent',
          description: 'Sent like to 0x9876...5432',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6), // 6 hours ago
          icon: <Heart className="h-4 w-4" />,
          color: 'text-red-400'
        },
        {
          id: '5',
          type: 'reward',
          title: 'Reward Earned',
          description: 'Earned 0.001 ETH reward',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
          icon: <Trophy className="h-4 w-4" />,
          color: 'text-yellow-400'
        }
      ];

      setActivities(mockActivities);
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTimeAgo = (timestamp: Date) => {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days > 0) {
      return `${days}d ago`;
    } else if (hours > 0) {
      return `${hours}h ago`;
    } else if (minutes > 0) {
      return `${minutes}m ago`;
    } else {
      return 'Just now';
    }
  };

  if (!isConnected) {
    return (
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Recent Activity</CardTitle>
          <CardDescription className="text-gray-400">
            Connect wallet to view your activity
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={<Clock className="h-12 w-12" />}
            title="Wallet Not Connected"
            description="Please connect wallet to view your recent activity"
          />
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (activities.length === 0) {
    return (
      <Card className="bg-gray-800 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white">Recent Activity</CardTitle>
          <CardDescription className="text-gray-400">
            Your latest activity records
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={<Clock className="h-12 w-12" />}
            title="No Activity"
            description="Start using OnlyIrys, your activity will appear here"
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gray-800 border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Recent Activity
        </CardTitle>
        <CardDescription className="text-gray-400">
          Your latest activity records
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {activities.map((activity) => (
            <div
              key={activity.id}
              className="flex items-start gap-3 p-3 rounded-lg bg-gray-700/30 border border-gray-600/50 hover:bg-gray-700/50 transition-colors"
            >
              <div className={`mt-0.5 ${activity.color}`}>
                {activity.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="text-white font-medium text-sm">
                    {activity.title}
                  </h4>
                  <span className="text-gray-400 text-xs">
                    {formatTimeAgo(activity.timestamp)}
                  </span>
                </div>
                <p className="text-gray-400 text-sm mt-1 truncate">
                  {activity.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* View More Button */}
        <button
          onClick={() => window.location.href = '/history'}
          className="w-full mt-4 py-2 px-4 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors text-sm"
        >
          View Full History
        </button>
      </CardContent>
    </Card>
  );
}
