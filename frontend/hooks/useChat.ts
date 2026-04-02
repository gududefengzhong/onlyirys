'use client';

import { useState, useCallback, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { toast } from 'sonner';
import {
  generateConversationId,
  validateMessageContent,
  type ChatMessage,
  type Conversation
} from '../lib/chat';
import { ChatService } from '../lib/chat-service';
import { useHeartLink } from './useHeartLink';

interface MessagePointerEvent {
  from: `0x${string}`;
  to: `0x${string}`;
  conversationId: string;
  messageId: string;
  transactionHash: string;
  blockNumber: string;
}

interface UseConversationsReturn {
  conversations: Conversation[];
  loading: boolean;
  error: string | null;
  refreshConversations: () => Promise<void>;
}

interface UseChatReturn {
  messages: ChatMessage[];
  loading: boolean;
  error: string | null;
  sendMessage: (to: `0x${string}`, content: string) => Promise<void>;
  refreshMessages: () => Promise<void>;
  sending: boolean;
}

/**
 * 获取用户的所有会话
 */
export function useConversations(): UseConversationsReturn {
  const { address } = useAccount();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshConversations = useCallback(async () => {
    if (!address) {
      setConversations([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 获取用户相关的消息指针事件
      const response = await fetch(`/api/messages?user=${address}`);
      if (!response.ok) {
        throw new Error('Failed to fetch messages');
      }

      const data = await response.json();
      const messageEvents: MessagePointerEvent[] = data.messages || [];

      // 按会话分组
      const conversationMap = new Map<string, {
        participants: [`0x${string}`, `0x${string}`];
        messageIds: string[];
        lastBlockNumber: bigint;
      }>();

      for (const event of messageEvents) {
        const conversationId = generateConversationId(event.from, event.to);
        
        if (!conversationMap.has(conversationId)) {
          conversationMap.set(conversationId, {
            participants: [event.from, event.to],
            messageIds: [],
            lastBlockNumber: BigInt(0)
          });
        }

        const conversation = conversationMap.get(conversationId)!;
        conversation.messageIds.push(event.messageId);
        
        const blockNumber = BigInt(event.blockNumber);
        if (blockNumber > conversation.lastBlockNumber) {
          conversation.lastBlockNumber = blockNumber;
        }
      }

      // 转换为 Conversation 对象
      const conversationList: Conversation[] = [];
      
      for (const [conversationId, data] of conversationMap) {
        // 获取最新消息（这里简化处理，实际可能需要从 Irys 获取）
        conversationList.push({
          id: conversationId,
          participants: data.participants,
          lastMessageAt: Date.now(), // 简化处理
          messageCount: data.messageIds.length
        });
      }

      // 按最后消息时间排序
      conversationList.sort((a, b) => b.lastMessageAt - a.lastMessageAt);

      setConversations(conversationList);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load conversations';
      setError(errorMessage);
      console.error('Error loading conversations:', err);
    } finally {
      setLoading(false);
    }
  }, [address]);

  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);

  return {
    conversations,
    loading,
    error,
    refreshConversations
  };
}

/**
 * 管理特定会话的聊天消息
 */
export function useChat(conversationId: string | null): UseChatReturn {
  const { address } = useAccount();
  const { pushMessage } = useHeartLink();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshMessages = useCallback(async () => {
    if (!conversationId) {
      setMessages([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('[useChat] 开始获取消息，conversationId:', conversationId);

      // 使用新的聊天 API 端点
      const response = await fetch(`/api/chat/conversations/${conversationId}/messages`);
      if (!response.ok) {
        throw new Error('Failed to fetch messages from chat API');
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'API returned error');
      }

      const messages = data.data.messages || [];
      console.log('[useChat] 从聊天 API 获取的消息:', messages);

      setMessages(messages);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load messages';
      setError(errorMessage);
      console.error('Error loading messages:', err);
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  const sendMessage = useCallback(async (to: `0x${string}`, content: string) => {
    if (!address) {
      toast.error('请先连接钱包');
      return;
    }

    // 验证消息内容
    const validation = validateMessageContent(content);
    if (!validation.isValid) {
      toast.error(validation.error);
      return;
    }

    setSending(true);

    try {
      console.log('[useChat] 开始发送消息:', { from: address, to, content: content.substring(0, 50) });

      // 1. 使用 ChatService 发送消息（包含 Irys 上传和 Folder 更新）
      const serviceToast = toast.loading('正在发送消息...');
      const result = await ChatService.sendMessage(address, to, content);
      toast.dismiss(serviceToast);

      // 验证返回结果
      if (!result || !result.message) {
        throw new Error('ChatService.sendMessage 返回无效结果');
      }

      // 2. 保存消息到数据库
      try {
        const dbResponse = await fetch('/api/chat/send-message', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: result.message
          })
        });

        if (dbResponse.ok) {
          console.log('[useChat] 消息已保存到数据库');
        } else {
          console.warn('[useChat] 数据库保存失败，但消息已上传到 Irys');
        }
      } catch (dbError) {
        console.warn('[useChat] 数据库保存失败，但消息已上传到 Irys:', dbError);
      }

      toast.success('消息已上传到 Irys Folder！');

      // 3. 调用合约的 pushMessage 函数
      const blockchainToast = toast.loading('正在提交消息指针到区块链...');
      const txHash = await pushMessage({
        to,
        conversationId: result.message.conversationId,
        irysId: result.message.irysId
      });
      toast.dismiss(blockchainToast);

      toast.success('消息发送成功！');

      // 4. 立即添加消息到本地状态，提供即时反馈
      const messageWithTx = {
        ...result.message,
        transactionHash: txHash
      };

      setMessages(prev => [...prev, messageWithTx]);

      console.log('[useChat] 消息发送成功:', {
        messageId: result.message.id,
        manifestId: result.manifestId,
        transactionHash: txHash
      });

      // 4. 异步刷新消息列表以获取最新的区块链状态
      setTimeout(() => {
        refreshMessages();
      }, 2000); // 2秒后刷新，给区块链时间确认交易

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '发送消息失败';
      toast.error(errorMessage);
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  }, [address, pushMessage, refreshMessages]);

  useEffect(() => {
    refreshMessages();
  }, [refreshMessages]);

  return {
    messages,
    loading,
    error,
    sendMessage,
    refreshMessages,
    sending
  };
}
