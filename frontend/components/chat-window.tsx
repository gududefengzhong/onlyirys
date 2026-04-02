'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, ArrowLeft, RefreshCw } from 'lucide-react';
import { useAccount } from 'wagmi';
import { useChat } from '../hooks/useChat';
import { useUserProfile } from '../hooks/useUserProfile';
import { formatMessageTime, type ChatMessage } from '../lib/chat';
import { Button, LoadingSpinner, ErrorState, EmptyState } from './ui';

interface ChatWindowProps {
  conversationId: string;
  otherUser?: `0x${string}`;
  otherUserName?: string;
  onBack?: () => void;
}

function MessageBubble({
  message,
  isOwn,
  userProfile
}: {
  message: ChatMessage;
  isOwn: boolean;
  userProfile?: {
    displayName?: string;
    avatar?: string;
  };
}) {
  const displayName = userProfile?.displayName || `${message.from.slice(0, 6)}...${message.from.slice(-4)}`;
  const avatarUrl = userProfile?.avatar;

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`flex gap-3 max-w-[80%] ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* 用户头像 */}
        <div className="flex-shrink-0">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName}
              className="w-8 h-8 rounded-full object-cover border border-white/20"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-white text-xs font-medium">
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        {/* 消息内容 */}
        <div className="flex flex-col">
          {/* 用户名 */}
          <div className={`text-xs text-white/60 mb-1 ${isOwn ? 'text-right' : 'text-left'}`}>
            {isOwn ? 'Me' : displayName}
          </div>

          {/* 消息气泡 */}
          <div
            className={`rounded-2xl px-4 py-2 ${
              isOwn
                ? 'bg-pink-500 text-white'
                : 'bg-white/10 text-white border border-white/20'
            }`}
          >
            <p className="text-sm leading-relaxed">{message.content}</p>
            <div className={`flex items-center gap-2 mt-1 text-xs ${
              isOwn ? 'text-pink-100' : 'text-white/60'
            }`}>
              <span>{formatMessageTime(message.timestamp)}</span>
              {message.transactionHash && (
                <a
                  href={`https://testnet-explorer.irys.xyz/tx/${message.transactionHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                  title="View on Irys Explorer"
                >
                  📄
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MessageInput({ 
  onSend, 
  disabled 
}: { 
  onSend: (content: string) => void; 
  disabled: boolean;
}) {
  const [content, setContent] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim() && !disabled) {
      onSend(content.trim());
      setContent('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    
    // 自动调整高度
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-3 p-4 border-t border-white/10">
      <textarea
        ref={textareaRef}
        value={content}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
        disabled={disabled}
        className="flex-1 bg-white/5 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/50 resize-none focus:outline-none focus:border-pink-500 focus:ring-1 focus:ring-pink-500 disabled:opacity-50"
        style={{ minHeight: '44px', maxHeight: '120px' }}
      />
      <Button
        type="submit"
        disabled={!content.trim() || disabled}
        variant="primary"
        size="md"
        icon={<Send className="h-4 w-4" />}
        className="self-end"
      >
        Send
      </Button>
    </form>
  );
}

export function ChatWindow({ conversationId, otherUser, otherUserName, onBack }: ChatWindowProps) {
  const { address } = useAccount();
  const { messages, loading, error, sendMessage, refreshMessages, sending } = useChat(conversationId);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 从conversationId中提取对方用户地址
  const getOtherUserFromConversation = (): `0x${string}` | null => {
    if (otherUser) return otherUser;

    // 从conversationId中提取对方用户地址（格式：address1-address2）
    if (conversationId && address) {
      const addresses = conversationId.split('-');
      if (addresses.length === 2) {
        const [addr1, addr2] = addresses;
        return (addr1.toLowerCase() === address.toLowerCase() ? addr2 : addr1) as `0x${string}`;
      }
    }

    // 如果没有直接传入otherUser，尝试从messages中获取
    if (messages.length > 0 && address) {
      const firstMessage = messages[0];
      return firstMessage.from.toLowerCase() === address.toLowerCase()
        ? firstMessage.to
        : firstMessage.from;
    }

    return null;
  };

  const currentOtherUser = getOtherUserFromConversation();
  const { profile: otherUserProfile } = useUserProfile(currentOtherUser || '0x0');
  const { profile: myProfile } = useUserProfile(address || '0x0');

  // 获取消息Send者的资料
  const getUserProfile = (userAddress: string) => {
    if (userAddress.toLowerCase() === address?.toLowerCase()) {
      return myProfile;
    } else if (userAddress.toLowerCase() === currentOtherUser?.toLowerCase()) {
      return otherUserProfile;
    }
    return null;
  };

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (content: string) => {
    if (!currentOtherUser) {
      console.error('Cannot determine other user address');
      return;
    }
    await sendMessage(currentOtherUser, content);
  };

  const displayName = otherUserName || otherUserProfile?.displayName || (currentOtherUser ? `${currentOtherUser.slice(0, 6)}...${currentOtherUser.slice(-4)}` : 'Unknown User');

  return (
    <div className="flex flex-col h-full bg-black/20 rounded-2xl border border-white/10 overflow-hidden">
      {/* 头部 */}
      <div className="flex items-center gap-3 p-4 border-b border-white/10 bg-white/5">
        {onBack && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            icon={<ArrowLeft className="h-4 w-4" />}
          />
        )}
        <div className="flex-1">
          <h3 className="text-white font-medium">{displayName}</h3>
          <p className="text-xs text-white/60">
            {messages.length > 0 ? `${messages.length} messages` : 'Start chatting'}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={refreshMessages}
          disabled={loading}
          icon={<RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}
        >
        </Button>
      </div>

      {/* 消息区域 */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading && messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <LoadingSpinner size="md" />
          </div>
        ) : error ? (
          <ErrorState
            message="Failed to load messages"
            onRetry={refreshMessages}
            variant="inline"
          />
        ) : messages.length === 0 ? (
          <EmptyState
            title="No messages yet"
            description="Send第一messagesStart chatting吧"
            variant="dashed"
          />
        ) : (
          <>
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                isOwn={message.from.toLowerCase() === address?.toLowerCase()}
                userProfile={getUserProfile(message.from) || undefined}
              />
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* 输入区域 */}
      <MessageInput onSend={handleSendMessage} disabled={sending || loading} />
      
      {sending && (
        <div className="px-4 py-2 bg-pink-500/10 border-t border-pink-500/20">
          <div className="flex items-center gap-2 text-sm text-pink-300">
            <LoadingSpinner size="sm" />
            <span>正在Send消息...</span>
          </div>
        </div>
      )}
    </div>
  );
}
