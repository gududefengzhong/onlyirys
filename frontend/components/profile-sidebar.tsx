'use client';

import { useState, useEffect, Suspense, lazy } from 'react';
import { useRouter } from 'next/navigation';
import { useAccount } from 'wagmi';
import { generateConversationId } from '../lib/chat';
import { LoadingState } from './ui';

// 懒加载组件
const RewardPanel = lazy(() => import('./reward-panel').then(m => ({ default: m.RewardPanel })));
const PersonalStats = lazy(() => import('./personal-stats').then(m => ({ default: m.PersonalStats })));
const LikeHistory = lazy(() => import('./like-history').then(m => ({ default: m.LikeHistory })));
const MatchList = lazy(() => import('./match-list').then(m => ({ default: m.MatchList })));

interface ProfileSidebarProps {
  className?: string;
}

export function ProfileSidebar({ className = "" }: ProfileSidebarProps) {
  const [loadStage, setLoadStage] = useState(0);
  const router = useRouter();
  const { address } = useAccount();

  // 处理开始聊天
  const handleStartChat = (otherUser: `0x${string}`) => {
    if (!address) return;

    const conversationId = generateConversationId(address, otherUser);
    router.push(`/chat/${conversationId}`);
  };

  // 分阶段加载组件以避免同时发起太多请求
  useEffect(() => {
    const timer1 = setTimeout(() => setLoadStage(1), 100);   // 立即加载RewardPanel
    const timer2 = setTimeout(() => setLoadStage(2), 500);   // 500ms后加载PersonalStats
    const timer3 = setTimeout(() => setLoadStage(3), 1000);  // 1s后加载LikeHistory
    const timer4 = setTimeout(() => setLoadStage(4), 1500);  // 1.5s后加载MatchList

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, []);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* 阶段1：赏金面板 - 最重要，优先加载 */}
      {loadStage >= 1 && (
        <Suspense fallback={<LoadingState message="加载赏金信息..." size="sm" />}>
          <RewardPanel />
        </Suspense>
      )}

      {/* 阶段2：个人统计 */}
      {loadStage >= 2 && (
        <Suspense fallback={<LoadingState message="加载统计信息..." size="sm" />}>
          <PersonalStats />
        </Suspense>
      )}

      {/* 阶段3：Like历史 */}
      {loadStage >= 3 && (
        <Suspense fallback={<LoadingState message="加载Like历史..." size="sm" />}>
          <LikeHistory defaultType="all" limit={5} />
        </Suspense>
      )}

      {/* 阶段4：匹配列表 */}
      {loadStage >= 4 && (
        <Suspense fallback={<LoadingState message="加载匹配信息..." size="sm" />}>
          <MatchList onStartChat={handleStartChat} />
        </Suspense>
      )}
    </div>
  );
}
