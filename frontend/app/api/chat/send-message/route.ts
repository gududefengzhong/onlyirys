import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../lib/database';

// 生成会话 ID
function generateConversationId(userA: string, userB: string): string {
  const [addr1, addr2] = [userA.toLowerCase(), userB.toLowerCase()].sort();
  return `${addr1}-${addr2}`;
}

/**
 * 保存消息到数据库 API
 * POST /api/chat/send-message
 */
export async function POST(request: NextRequest) {
  try {
    const { message } = await request.json();

    if (!message || !message.from || !message.to || !message.content || !message.id) {
      return NextResponse.json(
        { error: '缺少必要参数: message with id, from, to, content' },
        { status: 400 }
      );
    }

    console.log('[Save Message API] 保存消息到数据库:', {
      messageId: message.id,
      from: message.from,
      to: message.to
    });

    const conversationId = generateConversationId(message.from, message.to);

    // 保存消息到数据库
    
    // 确保对话记录存在
    await prisma.conversation.upsert({
      where: { conversationId },
      update: {
        lastMessageAt: new Date(),
        messageCount: { increment: 1 }
      },
      create: {
        conversationId,
        userA: message.from,
        userB: message.to,
        lastMessageAt: new Date(),
        messageCount: 1
      }
    });

    // 保存消息到数据库
    const savedMessage = await prisma.chatMessage.create({
      data: {
        conversationId,
        messageId: message.id,
        fromAddress: message.from,
        toAddress: message.to,
        content: message.content,
        irysId: message.irysId,
        transactionHash: message.transactionHash,
        blockNumber: null, // 暂时为空，可以后续通过区块链事件更新
        timestamp: new Date(message.timestamp)
      }
    });

    console.log('[Save Message API] 消息已保存到数据库:', savedMessage.id);

    return NextResponse.json({
      success: true,
      data: {
        databaseId: savedMessage.id
      }
    });

  } catch (error) {
    console.error('[Send Message API] 发送消息失败:', error);
    return NextResponse.json(
      { 
        error: '发送消息失败',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
