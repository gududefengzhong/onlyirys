import { createIrysUploader } from './irys';
import { generateConversationId, type ChatMessage } from './chat';

/**
 * 基于 Irys Onchain Folders 的聊天记录存储服务
 * 
 * 架构设计：
 * 1. 每个对话创建一个 mutable onchain folder
 * 2. 消息以时间戳为路径名存储在文件夹中
 * 3. 使用 Root-TX 标签实现文件夹的可变性
 * 4. 通过 manifest ID 访问整个对话历史
 */

interface ConversationManifest {
  manifestId: string;
  conversationId: string;
  participants: [`0x${string}`, `0x${string}`];
  messageCount: number;
  lastMessageAt: number;
  createdAt: number;
}

interface MessageMetadata {
  messageId: string;
  timestamp: number;
  from: `0x${string}`;
  to: `0x${string}`;
  irysId: string;
  transactionHash?: string;
}

export class ChatFoldersService {
  
  /**
   * 创建新的对话文件夹
   */
  static async createConversationFolder(
    userA: `0x${string}`,
    userB: `0x${string}`
  ): Promise<ConversationManifest> {
    try {
      const irysUploader = await createIrysUploader();
      const conversationId = generateConversationId(userA, userB);
      
      // 创建初始空的 manifest
      const initialManifest = {
        manifest: "irys/paths",
        version: "0.2.0",
        paths: {} as Record<string, { id: string }>
      };
      
      // 上传初始 manifest
      const manifestTags = [
        { name: "Type", value: "manifest" },
        { name: "Content-Type", value: "application/x.irys-manifest+json" },
        { name: "Conversation-ID", value: conversationId },
        { name: "Participants", value: `${userA},${userB}` },
        { name: "App-Name", value: "iSwipe-Chat" },
        { name: "App-Version", value: "1.0" }
      ];
      
      const manifestJson = JSON.stringify(initialManifest);
      const manifestBytes = new TextEncoder().encode(manifestJson);

      const receipt = await irysUploader.upload(
        manifestBytes,
        { tags: manifestTags }
      );
      
      const conversationManifest: ConversationManifest = {
        manifestId: receipt.id,
        conversationId,
        participants: [userA, userB],
        messageCount: 0,
        lastMessageAt: Date.now(),
        createdAt: Date.now()
      };
      
      console.log(`[ChatFolders] 对话文件夹已创建: ${receipt.id}`);
      console.log(`[ChatFolders] 访问地址: https://gateway.irys.xyz/mutable/${receipt.id}`);
      
      return conversationManifest;
      
    } catch (error) {
      console.error('[ChatFolders] 创建对话文件夹失败:', error);
      throw error;
    }
  }
  
  /**
   * 向对话文件夹添加新消息（增量写入）
   */
  static async addMessageToFolder(
    manifestId: string,
    message: ChatMessage
  ): Promise<string> {
    try {
      const irysUploader = await createIrysUploader();

      // 1. 下载当前 manifest（使用 mutable 端点获取最新版本）
      const currentManifest = await this.downloadMutableManifest(manifestId);

      // 2. 增量添加新消息到 manifest（避免覆盖历史数据）
      const messagePath = `msg_${message.timestamp}_${message.from.slice(-6)}`;
      currentManifest.paths[messagePath] = { id: message.irysId };

      console.log(`[ChatFolders] 增量添加消息: ${messagePath} -> ${message.irysId}`);

      // 3. 上传更新后的 manifest（使用 Root-TX 实现增量更新）
      const manifestTags = [
        { name: "Type", value: "manifest" },
        { name: "Content-Type", value: "application/x.irys-manifest+json" },
        { name: "Root-TX", value: manifestId }, // 关键：链接到原始 manifest 实现增量更新
        { name: "Conversation-ID", value: message.conversationId },
        { name: "Message-Count", value: Object.keys(currentManifest.paths).length.toString() },
        { name: "App-Name", value: "iSwipe-Chat" },
        { name: "App-Version", value: "1.0" }
      ];

      const manifestJson = JSON.stringify(currentManifest);
      const manifestBytes = new TextEncoder().encode(manifestJson);

      const receipt = await irysUploader.upload(
        manifestBytes,
        { tags: manifestTags }
      );

      console.log(`[ChatFolders] 消息已增量添加到文件夹: ${messagePath}`);
      console.log(`[ChatFolders] 消息访问地址: https://gateway.irys.xyz/mutable/${manifestId}/${messagePath}`);
      console.log(`[ChatFolders] 新 manifest ID: ${receipt.id}`);

      return receipt.id; // 返回新的 manifest ID
      
    } catch (error) {
      console.error('[ChatFolders] 添加消息到文件夹失败:', error);
      throw error;
    }
  }
  
  /**
   * 获取对话中的所有消息（全量读取）
   */
  static async getConversationMessages(manifestId: string): Promise<ChatMessage[]> {
    try {
      console.log(`[ChatFolders] 全量读取对话消息，manifest ID: ${manifestId}`);

      // 1. 下载最新的 manifest（使用 mutable 端点获取最新版本）
      const manifest = await this.downloadMutableManifest(manifestId);

      // 2. 获取所有消息路径和 ID
      const messagePaths = Object.keys(manifest.paths || {});

      console.log(`[ChatFolders] 发现 ${messagePaths.length} 条消息:`, messagePaths);

      if (messagePaths.length === 0) {
        return [];
      }

      // 3. 并行获取所有消息内容（全量读取）
      const messages: ChatMessage[] = [];

      for (let i = 0; i < messagePaths.length; i++) {
        const path = messagePaths[i];
        try {
          const messageId = manifest.paths[path].id;
          const response = await fetch(`https://gateway.irys.xyz/${messageId}`);

          if (response.ok) {
            const messageData = await response.json();
            messages.push(messageData);
            console.log(`[ChatFolders] 成功读取消息 ${i + 1}/${messagePaths.length}: ${path}`);
          } else {
            console.warn(`[ChatFolders] 读取消息失败 ${path}: HTTP ${response.status}`);
          }
        } catch (error) {
          console.error(`[ChatFolders] 读取消息异常 ${path}:`, error);
        }
      }

      // 4. 按时间戳排序
      messages.sort((a, b) => a.timestamp - b.timestamp);

      console.log(`[ChatFolders] 全量读取完成，成功获取 ${messages.length}/${messagePaths.length} 条消息`);
      return messages;

    } catch (error) {
      console.error('[ChatFolders] 全量读取对话消息失败:', error);
      throw error;
    }
  }

  /**
   * 下载可变 manifest（获取最新版本）
   */
  private static async downloadMutableManifest(manifestId: string): Promise<any> {
    try {
      console.log(`[ChatFolders] 尝试下载 mutable manifest: ${manifestId}`);

      // 首先尝试 mutable 端点获取最新版本的 manifest
      const mutableResponse = await fetch(`https://gateway.irys.xyz/mutable/${manifestId}`);
      if (mutableResponse.ok) {
        const manifest = await mutableResponse.json();
        console.log(`[ChatFolders] 成功下载可变 manifest，包含 ${Object.keys(manifest.paths || {}).length} 个路径`);
        return manifest;
      }

      // 如果 mutable 端点失败（可能是第一次访问），回退到普通端点
      console.warn(`[ChatFolders] mutable 端点失败 (${mutableResponse.status}), 回退到普通端点`);
      const normalResponse = await fetch(`https://gateway.irys.xyz/${manifestId}`);
      if (!normalResponse.ok) {
        throw new Error(`HTTP ${normalResponse.status}: ${normalResponse.statusText}`);
      }

      const manifest = await normalResponse.json();
      console.log(`[ChatFolders] 成功下载普通 manifest，包含 ${Object.keys(manifest.paths || {}).length} 个路径`);
      return manifest;

    } catch (error) {
      console.error('[ChatFolders] 下载 manifest 失败:', error);
      throw error;
    }
  }
  
  /**
   * 查找用户的所有对话文件夹
   */
  static async getUserConversations(userAddress: `0x${string}`): Promise<ConversationManifest[]> {
    try {
      // 使用 GraphQL 查询用户参与的所有对话 manifest
      const query = `
        query GetUserConversations($userAddress: String!) {
          transactions(
            tags: [
              { name: "Type", values: ["manifest"] },
              { name: "App-Name", values: ["iSwipe-Chat"] },
              { name: "Participants", values: ["*${userAddress}*"] }
            ]
            first: 100
            sort: HEIGHT_DESC
          ) {
            edges {
              node {
                id
                tags {
                  name
                  value
                }
                block {
                  timestamp
                }
              }
            }
          }
        }
      `;
      
      const response = await fetch('https://arweave.net/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables: { userAddress } })
      });
      
      const result = await response.json();
      console.log('[ChatFolders] GraphQL 查询结果:', result);

      // 检查响应是否有效
      if (!result.data || !result.data.transactions || !result.data.transactions.edges) {
        console.warn('[ChatFolders] GraphQL 响应格式无效:', result);
        return [];
      }

      const conversations: ConversationManifest[] = [];

      for (const edge of result.data.transactions.edges) {
        const node = edge.node;
        const tags = node.tags.reduce((acc: any, tag: any) => {
          acc[tag.name] = tag.value;
          return acc;
        }, {});
        
        if (tags['Conversation-ID'] && tags['Participants']) {
          const participants = tags['Participants'].split(',') as [`0x${string}`, `0x${string}`];
          
          conversations.push({
            manifestId: node.id,
            conversationId: tags['Conversation-ID'],
            participants,
            messageCount: 0, // 需要从 manifest 中计算
            lastMessageAt: node.block.timestamp * 1000,
            createdAt: node.block.timestamp * 1000
          });
        }
      }
      
      return conversations;
      
    } catch (error) {
      console.error('[ChatFolders] 获取用户对话失败:', error);
      throw error;
    }
  }
  
  /**
   * 下载 manifest 文件
   */
  private static async downloadManifest(manifestId: string): Promise<any> {
    try {
      console.log(`[ChatFolders] 下载 manifest: ${manifestId}`);

      const response = await fetch(`https://gateway.irys.xyz/${manifestId}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const manifest = await response.json();
      console.log(`[ChatFolders] 成功下载 manifest:`, manifest);
      return manifest;

    } catch (error) {
      console.error('[ChatFolders] 下载 manifest 失败:', error);
      throw error;
    }
  }
  
  /**
   * 发送消息（集成版本）
   */
  static async sendMessage(
    from: `0x${string}`,
    to: `0x${string}`,
    content: string,
    manifestId?: string
  ): Promise<{ messageId: string; transactionHash: string; manifestId: string }> {
    try {
      const irysUploader = await createIrysUploader();
      const conversationId = generateConversationId(from, to);
      
      // 1. 创建消息对象
      const message: ChatMessage = {
        id: '', // 将在上传后设置
        conversationId,
        from,
        to,
        content,
        timestamp: Date.now(),
        irysId: '' // 将在上传后设置
      };
      
      // 2. 上传消息到 Irys
      const messageTags = [
        { name: "Content-Type", value: "application/json" },
        { name: "App-Name", value: "iSwipe-Chat" },
        { name: "App-Version", value: "1.0" },
        { name: "Type", value: "chat-message" },
        { name: "Conversation-ID", value: conversationId },
        { name: "From", value: from },
        { name: "To", value: to },
        { name: "Timestamp", value: message.timestamp.toString() }
      ];
      
      const messageJson = JSON.stringify(message);
      const messageBytes = new TextEncoder().encode(messageJson);

      const messageReceipt = await irysUploader.upload(
        messageBytes,
        { tags: messageTags }
      );
      
      message.id = messageReceipt.id;
      message.irysId = messageReceipt.id;
      message.transactionHash = messageReceipt.id; // Irys uses id as transaction hash
      
      // 3. 如果没有 manifestId，创建新的对话文件夹
      let currentManifestId = manifestId;
      if (!currentManifestId) {
        const conversationManifest = await this.createConversationFolder(from, to);
        currentManifestId = conversationManifest.manifestId;
      }
      
      // 4. 将消息添加到对话文件夹
      await this.addMessageToFolder(currentManifestId, message);
      
      return {
        messageId: message.id,
        transactionHash: messageReceipt.id || '',
        manifestId: currentManifestId
      };
      
    } catch (error) {
      console.error('[ChatFolders] 发送消息失败:', error);
      throw error;
    }
  }
}
