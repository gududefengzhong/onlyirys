import { NextRequest, NextResponse } from 'next/server';
import { parseConversationId } from '../../../../../../lib/chat-server';
import { prisma } from '../../../../../../lib/database';

/**
 * 获取特定对话的所有消息
 * GET /api/chat/conversations/[conversationId]/messages
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { conversationId: string } }
) {
  try {
    const conversationId = params.conversationId;
    
    if (!conversationId) {
      return NextResponse.json(
        { error: '缺少对话ID' },
        { status: 400 }
      );
    }

    console.log('[Chat Messages API] 获取对话消息:', conversationId);

    // 解析对话ID获取参与者地址
    const participants = parseConversationId(conversationId);
    if (!participants) {
      return NextResponse.json(
        { error: '无效的对话ID格式' },
        { status: 400 }
      );
    }

    // 从数据库获取消息
    const messages = await prisma.chatMessage.findMany({
      where: {
        conversationId: conversationId
      },
      orderBy: {
        timestamp: 'asc' // 按时间升序排列
      }
    });

    console.log('[Chat Messages API] 参与者:', participants);
    console.log('[Chat Messages API] 从数据库获取消息:', messages.length);

    // 转换数据格式以匹配前端期望的格式
    const formattedMessages = messages.map(msg => ({
      id: msg.messageId,
      conversationId: msg.conversationId,
      from: msg.fromAddress,
      to: msg.toAddress,
      content: msg.content,
      timestamp: msg.timestamp.getTime(),
      irysId: msg.irysId,
      transactionHash: msg.transactionHash,
      blockNumber: msg.blockNumber?.toString()
    }));

    return NextResponse.json({
      success: true,
      data: {
        conversationId,
        messages: formattedMessages,
        total: formattedMessages.length
      }
    });

  } catch (error) {
    console.error('[Chat Messages API] 获取消息失败:', error);
    return NextResponse.json(
      { 
        error: '获取消息失败',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

/**
 * 发送新消息到对话
 * POST /api/chat/conversations/[conversationId]/messages
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { conversationId: string } }
) {
  try {
    const conversationId = params.conversationId;
    const { message, transactionHash, blockNumber } = await request.json();

    if (!conversationId || !message) {
      return NextResponse.json(
        { error: '缺少必要参数' },
        { status: 400 }
      );
    }

    console.log('[Chat Messages API] 保存新消息:', {
      conversationId,
      messageId: message.id,
      transactionHash
    });

    // 解析对话ID获取参与者地址
    const participants = parseConversationId(conversationId);
    if (!participants) {
      return NextResponse.json(
        { error: '无效的对话ID格式' },
        { status: 400 }
      );
    }

    // 确保对话记录存在
    await prisma.conversation.upsert({
      where: { conversationId },
      update: {
        lastMessageAt: new Date(),
        messageCount: { increment: 1 }
      },
      create: {
        conversationId,
        userA: participants.userA,
        userB: participants.userB,
        lastMessageAt: new Date(),
        messageCount: 1
      }
    });

    // 保存消息到数据库
    const savedMessage = await prisma.chatMessage.create({
      data: {
        conversationId,
        messageId: message.id || message.irysId,
        fromAddress: message.from,
        toAddress: message.to,
        content: message.content,
        irysId: message.irysId,
        transactionHash: transactionHash || message.transactionHash,
        blockNumber: blockNumber ? BigInt(blockNumber) : null,
        timestamp: new Date(message.timestamp)
      }
    });

    console.log('[Chat Messages API] 消息已保存到数据库:', savedMessage.id);

    return NextResponse.json({
      success: true,
      data: {
        messageId: savedMessage.id,
        message: 'Message saved to database'
      }
    });

  } catch (error) {
    console.error('[Chat Messages API] 保存消息失败:', error);
    return NextResponse.json(
      {
        error: '保存消息失败',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
