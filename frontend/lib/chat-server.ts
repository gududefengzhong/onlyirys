// 服务器端聊天工具函数（不包含 'use client'）

/**
 * 生成会话 ID
 * 基于两个参与者地址生成唯一的会话 ID
 */
export function generateConversationId(userA: string, userB: string): string {
  // 确保地址顺序一致，避免 A->B 和 B->A 产生不同的会话 ID
  const [addr1, addr2] = [userA.toLowerCase(), userB.toLowerCase()].sort();
  return `${addr1}-${addr2}`;
}

/**
 * 验证消息内容
 */
export function validateMessageContent(content: string): { isValid: boolean; error?: string } {
  if (!content || content.trim().length === 0) {
    return { isValid: false, error: '消息内容不能为空' };
  }
  
  if (content.length > 1000) {
    return { isValid: false, error: '消息内容不能超过1000个字符' };
  }
  
  return { isValid: true };
}

/**
 * 验证以太坊地址格式
 */
export function isValidEthereumAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * 解析对话ID获取参与者地址
 */
export function parseConversationId(conversationId: string): { userA: string; userB: string } | null {
  const addresses = conversationId.split('-');
  if (addresses.length !== 2) {
    return null;
  }
  
  const [userA, userB] = addresses;
  if (!isValidEthereumAddress(userA) || !isValidEthereumAddress(userB)) {
    return null;
  }
  
  return { userA, userB };
}
