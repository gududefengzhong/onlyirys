'use client';

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { formatEther } from "viem";
import { Heart, Sparkles, X, RefreshCw } from "lucide-react";
import { useHeartLink } from "../hooks/useHeartLink";
import { Card, CardHeader, Button, LoadingState, EmptyState, ErrorState, Skeleton } from "./ui";

interface Candidate {
  address: `0x${string}`;
  nickname: string;
  tagline: string;
  bio?: string;
  minTip: string;
  publicHash: `0x${string}`;
  image: string;
}

interface ApiProfile {
  address: `0x${string}`;
  publicHash: `0x${string}`;
  minTip: string;
  transactionHash: `0x${string}`;
  explorerUrl: string | null;
  blockNumber: string;
}

interface ApiResponse {
  profiles?: ApiProfile[];
  error?: string;
  lastUpdated?: number;
  totalProfiles?: number;
  isIncremental?: boolean;
}

// 默认头像占位符
const DEFAULT_AVATAR = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400";

function guessNickname(address: string) {
  const suffix = address.slice(2, 6).toUpperCase();
  return `Irys-${suffix}`;
}

function guessTagline(hash: string) {
  const topics = ["链上旅人", "黑客松常客", "web3 创作者", "音乐治愈系", "NFT 收藏者"];
  const index = Number.parseInt(hash.slice(2, 6), 16) % topics.length;
  return topics[index];
}

export function ExploreGrid() {
  const { isConnected, like, fetchRequiredTip } = useHeartLink();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [processing, setProcessing] = useState<string | null>(null);
  const [loadedFromChain, setLoadedFromChain] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cacheInfo, setCacheInfo] = useState<{
    lastUpdated?: number;
    isIncremental?: boolean;
    totalProfiles?: number;
  }>({});

  const fetchProfiles = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('[ExploreGrid] 开始获取用户资料列表...');

      // 添加超时控制
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10秒超时

      const response = await fetch("/api/profiles", {
        cache: "no-store",
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) throw new Error("无法获取资料列表");

      const data = (await response.json()) as ApiResponse;
      console.log('[ExploreGrid] API 响应:', data);

      // 更新缓存信息
      setCacheInfo({
        lastUpdated: data.lastUpdated,
        isIncremental: data.isIncremental,
        totalProfiles: data.totalProfiles
      });

      if (!data.profiles || data.profiles.length === 0) {
        setLoadedFromChain(true);
        // 不显示 toast，在页面上显示提示信息即可
        return;
      }

      // 获取每个用户的真实资料数据
      console.log(`[ExploreGrid] 获取到 ${data.profiles.length} 个用户资料，开始获取详细信息`);

      const candidatesWithDetails = await Promise.all(
        data.profiles.map(async (profile, index) => {
          try {
            // 从 Irys 获取用户的完整资料
            const irysResponse = await fetch(`/api/irys-profiles?user=${profile.address}`);

            if (irysResponse.ok) {
              const irysData = await irysResponse.json();
              console.log(`[ExploreGrid] 获取到用户 ${profile.address} 的 Irys 资料:`, irysData);

              if (irysData.data) {
                // 处理图片 URLs
                const photos = irysData.images && irysData.images.length > 0 ?
                  irysData.images.map((img: any) => `https://gateway.irys.xyz/${img.id}`) :
                  [];

                return {
                  address: profile.address,
                  publicHash: profile.publicHash,
                  minTip: (Number(profile.minTip) / 1e18 || 0.1).toFixed(2),
                  nickname: irysData.data.displayName || guessNickname(profile.address),
                  tagline: irysData.data.tagline || guessTagline(profile.publicHash),
                  bio: irysData.data.bio || undefined,
                  image: photos.length > 0 ? photos[0] : DEFAULT_AVATAR
                };
              }
            }

            console.log(`[ExploreGrid] 用户 ${profile.address} 没有 Irys 资料，使用默认数据`);

            // 如果没有 Irys 资料，使用默认数据
            return {
              address: profile.address,
              publicHash: profile.publicHash,
              minTip: (Number(profile.minTip) / 1e18 || 0.1).toFixed(2),
              nickname: guessNickname(profile.address),
              tagline: guessTagline(profile.publicHash),
              image: DEFAULT_AVATAR
            };
          } catch (error) {
            console.error(`[ExploreGrid] 获取用户 ${profile.address} 资料失败:`, error);

            // 出错时使用默认数据
            return {
              address: profile.address,
              publicHash: profile.publicHash,
              minTip: (Number(profile.minTip) / 1e18 || 0.1).toFixed(2),
              nickname: guessNickname(profile.address),
              tagline: guessTagline(profile.publicHash),
              image: DEFAULT_AVATAR
            };
          }
        })
      );

      console.log(`[ExploreGrid] 完成资料获取，设置 ${candidatesWithDetails.length} 个候选人`);
      setCandidates(candidatesWithDetails);
      setLoadedFromChain(true);
    } catch (error) {
      console.warn("[iSwipe] 获取资料失败", error);
      const errorMessage = error instanceof Error ? error.message : "获取资料失败";
      setError(errorMessage);
      // 不显示 toast，在页面上显示提示信息即可
      setLoadedFromChain(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfiles();
  }, []);

  const empty = useMemo(() => candidates.length === 0, [candidates]);

  const handleDislike = (address: string) => {
    setCandidates((prev) => prev.filter((item) => item.address !== address));
    toast("已记录，不再展示该用户", { description: "不会留痕，对方也不会收到通知" });
  };

  const handleLike = (candidate: Candidate) => {
    if (!isConnected) {
      toast.error("请先连接钱包", { description: "连接后才能发送心动赏金" });
      return;
    }

    setProcessing(candidate.address);

    const action = async () => {
      const requiredTip = await fetchRequiredTip(candidate.address);
      const requiredTipEther = formatEther(requiredTip);

      await like({ target: candidate.address, overrideAmount: requiredTipEther });

      setCandidates((prev) => prev.filter((item) => item.address !== candidate.address));
      return requiredTipEther;
    };

    const promise = action();

    toast.promise(promise, {
      loading: "正在确认链上交易...",
      success: (amount) => `打赏成功，本次支付 ${amount} IRYS` || "打赏成功",
      error: (error) => (error instanceof Error ? error.message : "打赏失败，请稍后再试")
    });

    promise.finally(() => setProcessing(null));
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-3xl border border-white/10 bg-black/40 p-5">
              <Skeleton className="h-56 w-full mb-4" />
              <Skeleton className="h-4 w-3/4 mb-2" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <div className="mt-8">
          <ErrorState
            message={error}
            onRetry={fetchProfiles}
          />
        </div>
      );
    }

    if (empty) {
      return (
        <div className="mt-8">
          <EmptyState
            icon={<Sparkles className="h-10 w-10" />}
            title="暂无更多候选"
            description="稍后会为你推送新的心动配对"
            variant="dashed"
          />
        </div>
      );
    }

    return (
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {candidates.map((candidate) => (
          <CandidateCard
            key={`${candidate.address}-${candidate.publicHash}`}
            candidate={candidate}
            processing={processing === candidate.address}
            onLike={() => handleLike(candidate)}
            onDislike={() => handleDislike(candidate.address)}
          />
        ))}
      </div>
    );
  };

  return (
    <Card>
      <CardHeader
        title="心动广场"
        description="浏览公开资料，点击 Like 支付心动赏金（前 50 次至少 0.1 IRYS，之后自动翻倍）。双方互赞即刻匹配。"
        icon={<Sparkles className="h-8 w-8" />}
        action={
          <Button
            variant="ghost"
            size="sm"
            onClick={fetchProfiles}
            icon={<RefreshCw className="h-4 w-4" />}
          >
            刷新
          </Button>
        }
      />

      {cacheInfo.lastUpdated && (
        <div className="mt-2 flex items-center gap-4 text-xs text-white/50">
          <span>
            最后更新: {new Date(cacheInfo.lastUpdated).toLocaleTimeString()}
          </span>
          {cacheInfo.isIncremental && (
            <span className="text-green-400">增量更新</span>
          )}
          {cacheInfo.totalProfiles && (
            <span>共 {cacheInfo.totalProfiles} 个资料</span>
          )}
        </div>
      )}
      {renderContent()}
    </Card>
  );
}

interface CandidateCardProps {
  candidate: Candidate;
  processing: boolean;
  onLike: () => void;
  onDislike: () => void;
}

function CandidateCard({ candidate, processing, onLike, onDislike }: CandidateCardProps) {
  return (
    <article className="flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-black/40">
      <div className="relative h-56 w-full overflow-hidden">
        <img src={candidate.image} alt={candidate.nickname} className="h-full w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4">
          <h3 className="text-lg font-semibold text-white">{candidate.nickname}</h3>
          <p className="mt-1 text-xs text-white/70">{candidate.tagline}</p>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5 text-sm text-white">
        <div>
          {candidate.bio && (
            <div className="mb-3">
              <p className="text-xs uppercase tracking-wide text-primary-200">个人简介</p>
              <p className="mt-1 text-xs text-white/80 line-clamp-2">{candidate.bio}</p>
            </div>
          )}

          <p className="text-xs uppercase tracking-wide text-primary-200">公开资料哈希</p>
          <p className="mt-1 font-mono text-xs text-white/60 truncate">{candidate.publicHash}</p>
          <p className="mt-3 text-xs text-white/60">基础最低赏金：{candidate.minTip} IRYS</p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={onDislike}
            icon={<X className="h-4 w-4" />}
          >
            不合适
          </Button>
          <Button
            size="sm"
            loading={processing}
            onClick={onLike}
            icon={<Heart className="h-4 w-4" />}
          >
            心动并支付
          </Button>
        </div>
      </div>
    </article>
  );
}
