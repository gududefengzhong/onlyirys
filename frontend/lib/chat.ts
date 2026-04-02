'use client';

import { createIrysUploader } from './irys';

// 聊天消息类型定义
export interface ChatMessage {
  id: string;
  conversationId: string;
  from: `0x${string}`;
  to: `0x${string}`;
  content: string;
  timestamp: number;
  irysId: string;
  transactionHash?: string;
  blockNumber?: bigint;
}

// 会话类型定义
export interface Conversation {
  id: string;
  participants: [`0x${string}`, `0x${string}`];
  lastMessage?: ChatMessage;
  lastMessageAt: number;
  messageCount: number;
}

// 消息上传到 Irys 的数据结构
interface IrysMessageData {
  type: 'chat-message';
  version: '1.0';
  conversationId: string;
  from: `0x${string}`;
  to: `0x${string}`;
  content: string;
  timestamp: number;
}

/**
 * 生成会话 ID
 * 基于两个参与者地址生成唯一的会话 ID
 */
export function generateConversationId(userA: `0x${string}`, userB: `0x${string}`): string {
  // 确保地址顺序一致，避免 A->B 和 B->A 产生不同的会话 ID
  const [addr1, addr2] = [userA.toLowerCase(), userB.toLowerCase()].sort();
  return `${addr1}-${addr2}`;
}

/**
 * 生成消息 ID
 * 基于消息内容和时间戳生成唯一的消息 ID
 */
export function generateMessageId(
  conversationId: string,
  from: `0x${string}`,
  content: string,
  timestamp: number
): string {
  // 使用简单的组合方式生成唯一ID
  return `${conversationId}-${from}-${timestamp}-${content.length}`;
}

/**
 * 上传消息到 Irys
 */
export async function uploadMessageToIrys(
  from: `0x${string}`,
  to: `0x${string}`,
  content: string
): Promise<{
  irysId: string;
  conversationId: string;
  totalCostFormatted: string;
  token: string;
}> {
  const uploader = await createIrysUploader();
  const timestamp = Date.now();
  const conversationId = generateConversationId(from, to);

  // 创建消息数据（messageId 将在上传后设置为 Irys ID）
  const messageData: IrysMessageData = {
    type: 'chat-message',
    version: '1.0',
    conversationId,
    from,
    to,
    content,
    timestamp
  };

  const messageJson = JSON.stringify(messageData, null, 2);
  const messageBytes = new TextEncoder().encode(messageJson);

  // 先上传获取 Irys ID，然后用作 messageId
  const receipt = await uploader.upload(messageBytes, {
    tags: [
      { name: 'Content-Type', value: 'application/json' },
      { name: 'App-Name', value: 'iSwipe' },
      { name: 'App-Version', value: '1.0' },
      { name: 'Data-Type', value: 'chat-message' },
      { name: 'Conversation-Id', value: conversationId },
      { name: 'From', value: from },
      { name: 'To', value: to },
      { name: 'Timestamp', value: timestamp.toString() }
    ]
  });



  // 使用receipt中的费用信息
  const totalCostFormatted = receipt.priceFormatted;
  const token = uploader.token;

  return {
    irysId: receipt.id,
    conversationId,
    totalCostFormatted,
    token
  };
}

/**
 * 从 Irys 获取消息内容
 */
export async function fetchMessageFromIrys(irysId: string): Promise<ChatMessage | null> {
  try {
    console.log('[fetchMessageFromIrys] 获取消息:', irysId);
    const response = await fetch(`https://gateway.irys.xyz/${irysId}`);
    if (!response.ok) {
      console.error('[fetchMessageFromIrys] HTTP 错误:', response.status, response.statusText);
      throw new Error(`Failed to fetch message: ${response.status}`);
    }

    const messageData: IrysMessageData = await response.json();
    console.log('[fetchMessageFromIrys] 获取到的数据:', messageData);

    // 验证数据格式
    if (messageData.type !== 'chat-message' || !messageData.conversationId) {
      console.error('[fetchMessageFromIrys] 数据格式无效:', messageData);
      throw new Error('Invalid message format');
    }

    const chatMessage = {
      id: irysId,
      conversationId: messageData.conversationId,
      from: messageData.from,
      to: messageData.to,
      content: messageData.content,
      timestamp: messageData.timestamp,
      irysId
    };

    console.log('[fetchMessageFromIrys] 转换后的消息:', chatMessage);
    return chatMessage;
  } catch (error) {
    console.error('[fetchMessageFromIrys] 获取消息失败:', irysId, error);
    return null;
  }
}

/**
 * 批量获取消息
 */
export async function fetchMessagesFromIrys(irysIds: string[]): Promise<ChatMessage[]> {
  console.log('[fetchMessagesFromIrys] 批量获取消息，IDs:', irysIds);

  const messages = await Promise.allSettled(
    irysIds.map(id => fetchMessageFromIrys(id))
  );

  const successfulMessages = messages
    .filter((result): result is PromiseFulfilledResult<ChatMessage> =>
      result.status === 'fulfilled' && result.value !== null
    )
    .map(result => result.value)
    .sort((a, b) => a.timestamp - b.timestamp);

  console.log('[fetchMessagesFromIrys] 成功获取的消息数量:', successfulMessages.length);
  console.log('[fetchMessagesFromIrys] 失败的请求:', messages.filter(r => r.status === 'rejected' || r.value === null));

  return successfulMessages;
}

/**
 * 格式化时间显示
 */
export function formatMessageTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  if (hours < 24) return `${hours} 小时前`;
  if (days < 7) return `${days} 天前`;
  
  return new Date(timestamp).toLocaleDateString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * 验证消息内容
 */
export function validateMessageContent(content: string): { isValid: boolean; error?: string } {
  if (!content.trim()) {
    return { isValid: false, error: '消息内容不能为空' };
  }
  
  if (content.length > 1000) {
    return { isValid: false, error: '消息内容不能超过 1000 字符' };
  }
  
  return { isValid: true };
}
