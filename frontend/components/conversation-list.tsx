'use client';

import { MessageCircle, RefreshCw } from 'lucide-react';
import { useAccount } from 'wagmi';
import { useConversations } from '../hooks/useChat';
import { formatMessageTime, type Conversation } from '../lib/chat';
import { useUserProfile } from '../hooks/useUserProfile';
import { Button, LoadingSpinner, ErrorState, EmptyState, Card, CardHeader } from './ui';

interface ConversationListProps {
  onSelectConversation: (conversationId: string, otherUser: `0x${string}`) => void;
}

function ConversationItem({
  conversation,
  currentUser,
  onClick
}: {
  conversation: Conversation;
  currentUser: `0x${string}`;
  onClick: () => void;
}) {
  // 确定对方用户
  const otherUser = conversation.participants.find(
    addr => addr.toLowerCase() !== currentUser.toLowerCase()
  ) || conversation.participants[0];

  const { profile } = useUserProfile(otherUser);
  const displayName = profile?.displayName || `${otherUser.slice(0, 6)}...${otherUser.slice(-4)}`;

  return (
    <button
      onClick={onClick}
      className="w-full p-4 rounded-xl border border-white/10 bg-black/30 hover:bg-black/40 transition-colors text-left"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="font-medium text-white">{displayName}</span>
        <span className="text-xs text-white/50">
          {formatMessageTime(conversation.lastMessageAt)}
        </span>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-white/70">
          {conversation.lastMessage?.content || 'Start chatting...'}
        </p>
        <div className="flex items-center gap-2 text-xs text-white/50">
          <MessageCircle className="h-3 w-3" />
          <span>{conversation.messageCount}</span>
        </div>
      </div>
    </button>
  );
}

export function ConversationList({ onSelectConversation }: ConversationListProps) {
  const { address } = useAccount();
  const { conversations, loading, error, refreshConversations } = useConversations();

  if (!address) {
    return (
      <Card className="flex h-full flex-col">
        <CardHeader
          title="Matched Conversations"
          description="Connect wallet to view your conversations"
          icon={<MessageCircle className="h-6 w-6" />}
        />
        <EmptyState
          title="Please Connect Wallet"
          description="Connect your wallet to view matched conversations"
        />
      </Card>
    );
  }

  const renderContent = () => {
    if (loading && conversations.length === 0) {
      return (
        <div className="flex items-center justify-center flex-1">
          <LoadingSpinner size="md" />
        </div>
      );
    }

    if (error) {
      return (
        <ErrorState
          title="Failed to Load Conversations"
          message={error}
          onRetry={refreshConversations}
          variant="inline"
        />
      );
    }

    if (conversations.length === 0) {
      return (
        <EmptyState
          icon={<MessageCircle className="h-8 w-8" />}
          title="No Matched Conversations"
          description="Go to Explore to find matches. When both users Like each other, you can start chatting"
          variant="dashed"
        />
      );
    }

    return (
      <div className="flex flex-col gap-3 flex-1">
        {conversations.map((conversation) => (
          <ConversationItem
            key={conversation.id}
            conversation={conversation}
            currentUser={address}
            onClick={() => {
              const otherUser = conversation.participants.find(
                addr => addr.toLowerCase() !== address.toLowerCase()
              ) || conversation.participants[0];
              onSelectConversation(conversation.id, otherUser);
            }}
          />
        ))}
      </div>
    );
  };

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="Matched Conversations"
        description="When both users Like each other, you can start chatting. Messages are stored on Irys"
        icon={<MessageCircle className="h-6 w-6" />}
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={refreshConversations}
            disabled={loading}
            icon={<RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}
          >
          </Button>
        }
      />

      <div className="flex flex-col gap-4 flex-1 min-h-0">
        {renderContent()}
      </div>

      {conversations.length > 0 && (
        <div className="pt-4 border-t border-white/10">
          <p className="text-xs text-white/50 text-center">
            {conversations.length} conversation{conversations.length > 1 ? 's' : ''}
          </p>
        </div>
      )}
    </Card>
  );
}
