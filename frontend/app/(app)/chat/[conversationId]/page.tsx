'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAccount } from 'wagmi';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { Button, Card, CardHeader, LoadingState, EmptyState } from '../../../../components/ui';
import { ChatWindow } from '../../../../components/chat-window';
import { ConversationList } from '../../../../components/conversation-list';

export default function ConversationPage() {
  const params = useParams();
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const conversationId = params.conversationId as string;

  useEffect(() => {
    if (!isConnected) {
      setError('请先连接钱包');
      setLoading(false);
      return;
    }

    if (!conversationId) {
      setError('无效的对话ID');
      setLoading(false);
      return;
    }

    // 验证conversationId格式（应该是两个地址用-连接）
    if (!conversationId.includes('-') || conversationId.split('-').length !== 2) {
      setError('无效的对话ID格式');
      setLoading(false);
      return;
    }

    setLoading(false);
  }, [isConnected, conversationId]);

  const handleBack = () => {
    router.back();
  };

  if (!isConnected) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <EmptyState
            title="请连接钱包"
            description="连接钱包后即可开始聊天"
            icon={<MessageCircle className="h-12 w-12" />}
          />
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <LoadingState message="正在加载对话..." />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <EmptyState
            title="加载失败"
            description={error}
            icon={<MessageCircle className="h-12 w-12" />}
            action={
              <Button onClick={handleBack}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                返回
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-violet-900">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* 页面标题 */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBack}
            className="text-white/70 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-white">聊天对话</h1>
            <p className="text-white/70 text-sm">与匹配用户的私密对话</p>
          </div>
        </div>

        {/* 聊天界面 */}
        <div className="grid gap-6 lg:grid-cols-[1fr,2fr]">
          {/* 左侧：对话列表 */}
          <Card>
            <CardHeader
              title="对话列表"
              description="您的所有对话"
              icon={<MessageCircle className="h-6 w-6" />}
            />
            <div className="h-[600px] overflow-hidden">
              <ConversationList
                onSelectConversation={(id, otherUser) => router.push(`/chat/${id}`)}
              />
            </div>
          </Card>

          {/* 右侧：聊天窗口 */}
          <Card>
            <div className="h-[700px] flex flex-col">
              <ChatWindow conversationId={conversationId} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
