/**
 * 心动广场组件 - 基于新数据架构
 * 
 * 功能：
 * 1. 使用 v2 API 获取用户数据
 * 2. 支持搜索和过滤
 * 3. 高性能数据加载
 */

"use client";

import { useState, useEffect, useMemo } from "react";
import { useAccount } from "wagmi";
import { formatEther } from "viem";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Card, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";
import { Heart, X, Search, Filter, Users, Activity } from "lucide-react";
import { useHeartLink } from "../hooks/useHeartLink";

// 用户数据接口
interface UserProfile {
  address: string;
  profileId: string;
  displayName: string;
  tagline: string;
  bio?: string;
  avatar?: string;
  minTip: string;
  contractStatus: string;
  lastSeen: number;
  createdAt: number;
  updatedAt: number;
}

// API 响应接口
interface UsersApiResponse {
  success: boolean;
  users: UserProfile[];
  total: number;
  hasMore: boolean;
  page: number;
  limit: number;
  timestamp: number;
}

// 统计信息接口
interface UserStats {
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  newUsersThisWeek: number;
  topUsers: UserProfile[];
}

export default function ExploreGridV2() {
  const { isConnected } = useAccount();
  const { like, fetchRequiredTip } = useHeartLink();
  
  // 状态管理
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  
  // 搜索和过滤状态
  const [searchKeyword, setSearchKeyword] = useState("");
  const [minTipFilter, setMinTipFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState<boolean | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  
  // 分页状态
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalUsers, setTotalUsers] = useState(0);
  
  /**
   * 获取用户列表
   */
  const fetchUsers = async (page = 1, reset = false) => {
    try {
      if (reset) {
        setLoading(true);
        setError(null);
      }
      
      console.log('[ExploreGridV2] 获取用户列表，页面:', page);
      
      // 构建查询参数
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20'
      });
      
      if (searchKeyword) params.append('keyword', searchKeyword);
      if (minTipFilter) params.append('minTip', minTipFilter);
      if (activeFilter !== null) params.append('active', activeFilter.toString());
      
      const response = await fetch(`/api/v2/users?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error(`API 错误: ${response.status}`);
      }
      
      const data: UsersApiResponse = await response.json();
      
      if (!data.success) {
        throw new Error('API 返回失败状态');
      }
      
      console.log('[ExploreGridV2] 获取到用户数据:', data);
      
      if (reset || page === 1) {
        setUsers(data.users);
      } else {
        setUsers(prev => [...prev, ...data.users]);
      }
      
      setHasMore(data.hasMore);
      setTotalUsers(data.total);
      setCurrentPage(page);
      
    } catch (error) {
      console.error('[ExploreGridV2] 获取用户失败:', error);
      setError(error instanceof Error ? error.message : '获取用户失败');

      // 不显示 mock 数据，保持空状态
      if (page === 1) {
        setUsers([]);
        setTotalUsers(0);
      }
    } finally {
      setLoading(false);
    }
  };
  
  /**
   * 获取统计信息
   */
  const fetchStats = async () => {
    try {
      const response = await fetch('/api/v2/users?stats=true');
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setStats(data.stats);
        }
      }
    } catch (error) {
      console.warn('[ExploreGridV2] 获取统计信息失败:', error);
    }
  };
  
  /**
   * 处理搜索
   */
  const handleSearch = () => {
    setCurrentPage(1);
    fetchUsers(1, true);
  };
  
  /**
   * 重置过滤器
   */
  const resetFilters = () => {
    setSearchKeyword("");
    setMinTipFilter("");
    setActiveFilter(null);
    setCurrentPage(1);
    fetchUsers(1, true);
  };
  
  /**
   * 加载更多
   */
  const loadMore = () => {
    if (hasMore && !loading) {
      fetchUsers(currentPage + 1);
    }
  };
  
  /**
   * 处理点赞
   */
  const handleLike = async (user: UserProfile) => {
    if (!isConnected) {
      toast.error("请先连接钱包");
      return;
    }
    
    setProcessing(user.address);
    
    try {
      const requiredTip = await fetchRequiredTip(user.address as `0x${string}`);
      const requiredTipEther = formatEther(requiredTip);
      
      await like({ target: user.address as `0x${string}`, overrideAmount: requiredTipEther });
      
      // 从列表中移除已点赞的用户
      setUsers(prev => prev.filter(u => u.address !== user.address));
      
      toast.success(`成功向 ${user.displayName} 发送心动赏金 ${requiredTipEther} IRYS`);
    } catch (error) {
      console.error('[ExploreGridV2] 点赞失败:', error);
      toast.error("发送心动赏金失败");
    } finally {
      setProcessing(null);
    }
  };
  
  /**
   * 处理跳过
   */
  const handleSkip = (user: UserProfile) => {
    setUsers(prev => prev.filter(u => u.address !== user.address));
    toast("已跳过该用户", { description: "不会留下任何记录" });
  };
  
  // 初始化
  useEffect(() => {
    fetchUsers(1, true);
    fetchStats();
  }, []);
  

  
  // 过滤后的用户列表
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      if (searchKeyword && !user.displayName.toLowerCase().includes(searchKeyword.toLowerCase()) &&
          !user.tagline.toLowerCase().includes(searchKeyword.toLowerCase())) {
        return false;
      }
      if (minTipFilter && parseFloat(user.minTip) < parseFloat(minTipFilter)) {
        return false;
      }
      // 移除 isActive 过滤，所有显示的用户都是已验证的
      return true;
    });
  }, [users, searchKeyword, minTipFilter, activeFilter]);
  
  return (
    <div className="space-y-6">
      {/* 统计信息 */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.totalUsers}</div>
              <div className="text-sm text-gray-600">总用户数</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{stats.activeUsers}</div>
              <div className="text-sm text-gray-600">活跃用户</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">{stats.newUsersToday}</div>
              <div className="text-sm text-gray-600">今日新增</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-orange-600">{stats.newUsersThisWeek}</div>
              <div className="text-sm text-gray-600">本周新增</div>
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* 搜索和过滤 */}
      <div className="space-y-4">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              placeholder="搜索用户名或标签..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              className="pl-10"
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          <Button onClick={handleSearch} variant="outline">
            搜索
          </Button>
          <Button 
            onClick={() => setShowFilters(!showFilters)} 
            variant="outline"
            className="flex items-center gap-2"
          >
            <Filter className="w-4 h-4" />
            过滤
          </Button>
        </div>
        
        {showFilters && (
          <div className="flex gap-2 p-4 bg-gray-50 rounded-lg">
            <Input
              placeholder="最低赏金 (IRYS)"
              value={minTipFilter}
              onChange={(e) => setMinTipFilter(e.target.value)}
              className="w-40"
            />
            <select
              value={activeFilter === null ? "" : activeFilter.toString()}
              onChange={(e) => setActiveFilter(e.target.value === "" ? null : e.target.value === "true")}
              className="px-3 py-2 border rounded-md"
            >
              <option value="">全部状态</option>
              <option value="true">活跃用户</option>
              <option value="false">非活跃用户</option>
            </select>
            <Button onClick={resetFilters} variant="outline" size="sm">
              重置
            </Button>
          </div>
        )}
      </div>
      
      {/* 用户网格 */}
      {loading && users.length === 0 ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">正在加载用户资料...</p>
        </div>
      ) : error && users.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-red-600 mb-4">加载失败: {error}</p>
          <Button onClick={() => fetchUsers(1, true)} variant="outline">
            重试
          </Button>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="text-center py-12">
          <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">没有找到匹配的用户</p>
          <Button onClick={resetFilters} variant="outline" className="mt-4">
            清除过滤条件
          </Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredUsers.map((user) => (
              <Card key={user.address} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="aspect-square relative">
                  <img
                    src={user.avatar || `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400`}
                    alt={user.displayName}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 right-2">
                    <Badge variant="default">
                      已验证
                    </Badge>
                  </div>
                </div>
                
                <CardContent className="p-4">
                  <h3 className="font-semibold text-lg mb-1">{user.displayName}</h3>
                  <p className="text-gray-600 text-sm mb-2">{user.tagline}</p>
                  {user.bio && (
                    <p className="text-gray-500 text-xs mb-3 line-clamp-2">{user.bio}</p>
                  )}
                  
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm text-gray-500">
                      最低赏金: {user.minTip} IRYS
                    </span>
                    <span className="text-xs text-gray-400">
                      {new Date(user.lastSeen).toLocaleDateString()}
                    </span>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      onClick={() => handleLike(user)}
                      disabled={processing === user.address}
                      className="flex-1 bg-pink-500 hover:bg-pink-600"
                    >
                      <Heart className="w-4 h-4 mr-2" />
                      {processing === user.address ? "处理中..." : "心动"}
                    </Button>
                    <Button
                      onClick={() => handleSkip(user)}
                      variant="outline"
                      size="sm"
                      className="w-10 h-10 p-0"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          
          {/* 加载更多 */}
          {hasMore && (
            <div className="text-center">
              <Button 
                onClick={loadMore} 
                disabled={loading}
                variant="outline"
                className="flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                    加载中...
                  </>
                ) : (
                  <>
                    <Activity className="w-4 h-4" />
                    加载更多
                  </>
                )}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
