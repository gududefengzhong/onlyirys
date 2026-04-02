import { ChatFoldersService } from './chat-folders';
import { generateConversationId, uploadMessageToIrys, type ChatMessage } from './chat';

/**
 * 简化的聊天服务
 * 主要依赖 Irys Folders 进行增量写入和全量读取
 * 数据库仅作为索引和缓存
 */

interface ConversationInfo {
  conversationId: string;
  manifestId: string;
  participants: [`0x${string}`, `0x${string}`];
  messageCount: number;
  lastMessageAt: number;
}

// 内存缓存对话 manifest ID
const conversationCache = new Map<string, string>();

export class ChatService {

  /**
   * 发送消息（完整流程）
   */
  static async sendMessage(
    from: `0x${string}`,
    to: `0x${string}`,
    content: string
  ): Promise<{
    message: ChatMessage;
    manifestId: string;
    transactionHash?: string;
  }> {
    try {
      const conversationId = generateConversationId(from, to);

      // 1. 上传消息内容到 Irys
      const uploadResult = await uploadMessageToIrys(from, to, content);

      // 2. 创建消息对象
      const message: ChatMessage = {
        id: uploadResult.irysId,
        conversationId: uploadResult.conversationId,
        from,
        to,
        content,
        timestamp: Date.now(),
        irysId: uploadResult.irysId
      };

      // 3. 获取或创建对话 manifest
      let manifestId = await this.getOrCreateConversationManifest(from, to);

      // 4. 增量添加消息到 Irys Folder
      const newManifestId = await ChatFoldersService.addMessageToFolder(manifestId, message);

      // 5. 更新缓存
      conversationCache.set(conversationId, newManifestId);

      return {
        message,
        manifestId: newManifestId
      };

    } catch (error) {
      console.error('[ChatService] 发送消息失败:', error);
      throw error;
    }
  }

  /**
   * 获取对话的所有消息（从数据库读取）
   */
  static async getConversationMessages(
    userA: `0x${string}`,
    userB: `0x${string}`
  ): Promise<ChatMessage[]> {
    try {
      const conversationId = generateConversationId(userA, userB);

      // 从数据库 API 获取消息
      const response = await fetch(`/api/chat/conversations/${conversationId}/messages`);

      if (!response.ok) {
        throw new Error(`Failed to fetch messages: ${response.statusText}`);
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch messages');
      }

      const messages = result.data.messages || [];

      return messages;

    } catch (error) {
      console.error('[ChatService] 获取对话消息失败:', error);
      throw error;
    }
  }

  /**
   * 通过 conversationId 获取消息
   */
  static async getMessagesByConversationId(conversationId: string): Promise<ChatMessage[]> {
    try {
      // 从 conversationId 解析出参与者地址
      const addresses = conversationId.split('-');
      if (addresses.length !== 2) {
        throw new Error('Invalid conversation ID format');
      }

      const [userA, userB] = addresses as [`0x${string}`, `0x${string}`];
      return await this.getConversationMessages(userA, userB);

    } catch (error) {
      console.error('[ChatService] 通过 conversationId 获取消息失败:', error);
      throw error;
    }
  }

  /**
   * 获取或创建对话 manifest
   */
  private static async getOrCreateConversationManifest(
    userA: `0x${string}`,
    userB: `0x${string}`
  ): Promise<string> {
    const conversationId = generateConversationId(userA, userB);

    // 1. 检查内存缓存
    if (conversationCache.has(conversationId)) {
      const cachedManifestId = conversationCache.get(conversationId)!;
      return cachedManifestId;
    }

    // 2. 尝试从 Irys 查找现有对话
    try {
      const existingConversations = await ChatFoldersService.getUserConversations(userA);
      const existingConversation = existingConversations.find(
        conv => conv.conversationId === conversationId
      );

      if (existingConversation) {
        conversationCache.set(conversationId, existingConversation.manifestId);
        return existingConversation.manifestId;
      }
    } catch (error) {
      // 数据库查询失败，继续创建新对话
    }

    // 3. 创建新对话
    try {
      const manifest = await ChatFoldersService.createConversationFolder(userA, userB);

      if (!manifest || !manifest.manifestId) {
        throw new Error('创建对话文件夹失败：返回的 manifest 无效');
      }

      // 4. 缓存新的 manifest ID
      conversationCache.set(conversationId, manifest.manifestId);

      return manifest.manifestId;
    } catch (error) {
      console.error('[ChatService] 创建对话文件夹失败:', error);
      throw new Error(`创建对话失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }

  /**
   * 获取用户的所有对话
   */
  static async getUserConversations(userAddress: `0x${string}`): Promise<ConversationInfo[]> {
    try {
      const conversations = await ChatFoldersService.getUserConversations(userAddress);

      return conversations.map(conv => ({
        conversationId: conv.conversationId,
        manifestId: conv.manifestId,
        participants: conv.participants,
        messageCount: conv.messageCount,
        lastMessageAt: conv.lastMessageAt
      }));

    } catch (error) {
      console.error('[ChatService] 获取用户对话失败:', error);
      throw error;
    }
  }

  /**
   * 清除缓存
   */
  static clearCache(): void {
    conversationCache.clear();
  }

  /**
   * 获取缓存状态
   */
  static getCacheStatus(): { size: number; keys: string[] } {
    return {
      size: conversationCache.size,
      keys: Array.from(conversationCache.keys())
    };
  }
}
