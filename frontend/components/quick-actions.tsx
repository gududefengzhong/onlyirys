'use client';

import { useRouter } from 'next/navigation';
import { useAccount } from 'wagmi';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Heart, Users, MessageCircle, User, Trophy, Settings } from 'lucide-react';
import { toast } from 'sonner';

interface QuickAction {
  icon: React.ReactNode;
  label: string;
  description: string;
  href?: string;
  onClick?: () => void;
  color: string;
  bgColor: string;
  borderColor: string;
  requiresWallet?: boolean;
}

export function QuickActions() {
  const router = useRouter();
  const { isConnected } = useAccount();

  const handleAction = (action: QuickAction) => {
    if (action.requiresWallet && !isConnected) {
      toast.error('Please connect wallet first');
      return;
    }

    if (action.onClick) {
      action.onClick();
    } else if (action.href) {
      router.push(action.href);
    }
  };

  const actions: QuickAction[] = [
    {
      icon: <User className="h-5 w-5" />,
      label: 'Edit Profile',
      description: 'Update your information',
      href: '/profile',
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/20',
      requiresWallet: true
    },
    {
      icon: <Heart className="h-5 w-5" />,
      label: 'Explore',
      description: 'Discover new people',
      href: '/explore',
      color: 'text-pink-400',
      bgColor: 'bg-pink-500/10',
      borderColor: 'border-pink-500/20'
    },
    {
      icon: <Users className="h-5 w-5" />,
      label: 'My Matches',
      description: 'View matched users',
      href: '/matches',
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/20',
      requiresWallet: true
    },
    {
      icon: <MessageCircle className="h-5 w-5" />,
      label: 'Start Chat',
      description: 'Chat with matches',
      href: '/chat',
      color: 'text-green-400',
      bgColor: 'bg-green-500/10',
      borderColor: 'border-green-500/20',
      requiresWallet: true
    },
    {
      icon: <Trophy className="h-5 w-5" />,
      label: 'View Rewards',
      description: 'Manage your rewards',
      href: '/rewards',
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500/10',
      borderColor: 'border-yellow-500/20',
      requiresWallet: true
    },
    {
      icon: <Settings className="h-5 w-5" />,
      label: 'System Status',
      description: 'View system info',
      href: '/status',
      color: 'text-gray-400',
      bgColor: 'bg-gray-500/10',
      borderColor: 'border-gray-500/20'
    }
  ];

  return (
    <Card className="bg-gray-800 border-gray-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Quick Actions
        </CardTitle>
        <CardDescription className="text-gray-400">
          Quick access to common features
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-3">
          {actions.map((action, index) => (
            <button
              key={index}
              onClick={() => handleAction(action)}
              disabled={action.requiresWallet && !isConnected}
              className={`
                p-3 rounded-lg border transition-all duration-200 text-left
                ${action.bgColor} ${action.borderColor}
                ${action.requiresWallet && !isConnected 
                  ? 'opacity-50 cursor-not-allowed' 
                  : 'hover:bg-opacity-80 hover:border-opacity-60 cursor-pointer'
                }
              `}
            >
              <div className="flex items-center gap-3">
                <div className={`${action.color}`}>
                  {action.icon}
                </div>
                <div className="flex-1">
                  <div className="text-white font-medium text-sm">
                    {action.label}
                  </div>
                  <div className="text-gray-400 text-xs">
                    {action.description}
                  </div>
                </div>
                {action.requiresWallet && !isConnected && (
                  <div className="text-xs text-red-400">
                    Wallet Required
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* Connection Prompt */}
        {!isConnected && (
          <div className="mt-4 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
            <div className="flex items-center gap-2 text-yellow-400 text-sm">
              <Settings className="h-4 w-4" />
              <span>Connect wallet to unlock more features</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
