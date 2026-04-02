/**
 * Explore Grid Component - Based on Global User Directory
 *
 * Features:
 * 1. Use v2 API to get user list from global user directory
 * 2. Support search, filtering and pagination
 * 3. High-performance data loading and like functionality
 */

"use client";

import { useState, useEffect, useMemo } from "react";
import { useAccount } from "wagmi";
import { formatEther } from "viem";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";

import { Heart, X, Users, RefreshCw } from "lucide-react";
import { useHeartLink } from "../hooks/useHeartLink";

// User profile interface - consistent with global user directory
interface UserProfile {
  address: string;
  profileId: string;
  displayName: string;
  tagline: string;
  bio?: string;
  avatar?: string;
  minTip: string;
  contractStatus: string;
  // Personal info fields
  gender?: string;
  age?: number;
  occupation?: string;
  education?: string;
  lastSeen: number;
  createdAt: number;
  updatedAt: number;
}

export function ExploreGridSimple() {
  const { isConnected, address } = useAccount();
  const { like, fetchRequiredTip } = useHeartLink();
  
  // State management
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [likedUsers, setLikedUsers] = useState<string[]>([]);

  // Filter state
  const [filters, setFilters] = useState({
    gender: "",
    ageRange: "",
    education: ""
  });
  const [showFilters, setShowFilters] = useState(false);

  /**
   * Get list of liked users
   */
  const fetchLikedUsers = async () => {
    if (!address) {
      setLikedUsers([]);
      return;
    }

    try {
      const response = await fetch(`/api/liked-users?user=${address}`);
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setLikedUsers(data.likedUsers || []);
          console.log('[ExploreGridSimple] Fetched liked users list:', data.likedUsers?.length || 0);
        }
      }
    } catch (error) {
      console.error('[ExploreGridSimple] Failed to fetch liked users:', error);
      setLikedUsers([]);
    }
  };

  /**
   * 从全局用户目录获取用户列表
   */
  const fetchUsersFromDirectory = async () => {
    try {
      setLoading(true);
      console.log('[ExploreGridSimple] 从全局用户目录获取用户列表...');

      const response = await fetch('/api/v2/users?limit=20&page=1');

      if (!response.ok) {
        throw new Error(`API 错误: ${response.status}`);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error('API 返回失败状态');
      }

      console.log('[ExploreGridSimple] 获取到用户数据:', data);

      // 过滤掉当前用户
      const filteredUsers = data.users.filter((user: UserProfile) =>
        !address || user.address.toLowerCase() !== address.toLowerCase()
      );

      setUsers(filteredUsers);

    } catch (error) {
      console.error('[ExploreGridSimple] 获取用户失败:', error);
      setUsers([]);
      toast.error("无法获取用户列表，请稍后重试");
    } finally {
      setLoading(false);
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
      // 从合约获取所需赏金
      const requiredTip = await fetchRequiredTip(user.address as `0x${string}`);
      const requiredTipEther = formatEther(requiredTip);

      const result = await like({ target: user.address as `0x${string}`, overrideAmount: requiredTipEther });

      if (result.success) {
        // 从列表中移除已点赞的用户
        setUsers(prev => prev.filter(u => u.address !== user.address));
        // 添加到已like用户列表
        setLikedUsers(prev => [...prev, user.address.toLowerCase()]);
        toast.success(`成功向 ${user.displayName} 发送心动赏金 ${requiredTipEther} IRYS`);
      } else {
        throw new Error(result.error || result.message);
      }
    } catch (error) {
      console.error('[ExploreGridSimple] 点赞失败:', error);

      // 检查是否是 "profile missing" 错误
      const errorMessage = error instanceof Error ? error.message : String(error);
      if (errorMessage.includes('profile missing')) {
        toast.error("该用户尚未完成资料注册", {
          description: "用户需要先创建并提交资料到合约"
        });
      } else {
        toast.error("发送心动赏金失败", {
          description: errorMessage
        });
      }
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
    fetchUsersFromDirectory();
    fetchLikedUsers();
  }, [address]); // eslint-disable-line react-hooks/exhaustive-deps
  
  // 过滤掉当前用户、已like用户并应用筛选条件
  const filteredUsers = useMemo(() => {
    let result = users;

    // 过滤掉当前用户
    if (address) {
      result = result.filter(user => user.address.toLowerCase() !== address.toLowerCase());
    }

    // 过滤掉已like的用户
    if (likedUsers.length > 0) {
      result = result.filter(user => !likedUsers.includes(user.address.toLowerCase()));
    }

    // 应用筛选条件
    result = result.filter(user => {
      // 性别筛选
      if (filters.gender && user.gender !== filters.gender) {
        return false;
      }

      // 年龄范围筛选
      if (filters.ageRange && user.age) {
        const [minAge, maxAge] = filters.ageRange.split('-').map(Number);
        if (user.age < minAge || user.age > maxAge) {
          return false;
        }
      }

      // 教育情况筛选
      if (filters.education && user.education !== filters.education) {
        return false;
      }

      return true;
    });

    return result;
  }, [users, address, likedUsers, filters]);
  
  return (
    <div className="space-y-6">
      {/* Refresh Button and Filters */}
      <div className="flex justify-between items-center">
        <div className="text-sm text-gray-400">
          {filteredUsers.length > 0 ? `Found ${filteredUsers.length} users` : "No other users"}
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => setShowFilters(!showFilters)}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Users className="w-4 h-4" />
            Filter
          </Button>
          <Button
            onClick={fetchUsersFromDirectory}
            disabled={loading}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <Card className="bg-gray-800 border-gray-700">
          <CardContent className="p-4">
            <div className="grid gap-4 md:grid-cols-3">
              {/* Gender Filter */}
              <div>
                <label className="block text-sm font-medium text-white mb-2">Gender</label>
                <select
                  value={filters.gender}
                  onChange={(e) => setFilters(prev => ({ ...prev, gender: e.target.value }))}
                  className="w-full rounded-lg border border-gray-600 bg-gray-700 px-3 py-2 text-sm text-white"
                >
                  <option value="">All</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Age Range Filter */}
              <div>
                <label className="block text-sm font-medium text-white mb-2">Age</label>
                <select
                  value={filters.ageRange}
                  onChange={(e) => setFilters(prev => ({ ...prev, ageRange: e.target.value }))}
                  className="w-full rounded-lg border border-gray-600 bg-gray-700 px-3 py-2 text-sm text-white"
                >
                  <option value="">All</option>
                  <option value="18-25">18-25 years</option>
                  <option value="26-30">26-30 years</option>
                  <option value="31-35">31-35 years</option>
                  <option value="36-40">36-40 years</option>
                  <option value="41-50">41-50 years</option>
                  <option value="51-100">50+ years</option>
                </select>
              </div>

              {/* Education Filter */}
              <div>
                <label className="block text-sm font-medium text-white mb-2">Education</label>
                <select
                  value={filters.education}
                  onChange={(e) => setFilters(prev => ({ ...prev, education: e.target.value }))}
                  className="w-full rounded-lg border border-gray-600 bg-gray-700 px-3 py-2 text-sm text-white"
                >
                  <option value="">All</option>
                  <option value="high_school">High School or below</option>
                  <option value="college">College</option>
                  <option value="bachelor">Bachelor</option>
                  <option value="master">Master</option>
                  <option value="phd">PhD</option>
                </select>
              </div>
            </div>

            {/* Clear Filters Button */}
            <div className="mt-4 flex justify-end">
              <Button
                onClick={() => setFilters({ gender: "", ageRange: "", education: "" })}
                variant="outline"
                size="sm"
              >
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* User Grid */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading user profiles...</p>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="text-center py-12">
          <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 mb-2">No other users yet</p>
          <p className="text-gray-500 text-sm">Invite friends to create profiles and start your dating journey!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredUsers.map((user) => (
            <Card key={user.address} className="overflow-hidden hover:shadow-lg transition-shadow">
              <div className="aspect-square relative">
                <img
                  src={user.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400"}
                  alt={user.displayName}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2 right-2">
                  <div className="bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                    Verified
                  </div>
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
                    Min price: {user.minTip || '0'} IRYS
                  </span>
                  <span className="text-xs text-gray-400">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={() => handleLike(user)}
                    disabled={processing === user.address || !isConnected}
                    className="flex-1 bg-pink-500 hover:bg-pink-600"
                  >
                    <Heart className="w-4 h-4 mr-2" />
                    {processing === user.address ? "Processing..." : "Like"}
                  </Button>
                  <Button
                    onClick={() => handleSkip(user)}
                    variant="outline"
                    size="sm"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      
      {/* Connect Wallet Prompt */}
      {!isConnected && (
        <div className="text-center py-6">
          <p className="text-gray-500 text-sm">
            Connect wallet to send like payments
          </p>
        </div>
      )}
    </div>
  );
}
