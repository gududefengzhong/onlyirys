/**
 * 数据架构管理页面
 * 
 * 功能：
 * 1. 初始化数据架构
 * 2. 健康检查
 * 3. 系统维护
 */

"use client";

import { useState, useEffect } from "react";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Alert, AlertDescription } from "../../../components/ui/alert";
import { 
  Database, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  RefreshCw, 
  Settings,
  Users,
  Activity,
  BarChart3,
  Zap
} from "lucide-react";
import { toast } from "sonner";

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  checks: Record<string, boolean>;
  lastUpdated: number;
  components?: Record<string, boolean>;
  metrics?: {
    totalUsers: number;
    activeUsers: number;
    totalLikes: number;
    totalMatches: number;
    lastActivity: number;
  };
  performance?: {
    responseTime: number;
    cacheHitRate: number;
    errorRate: number;
  };
  healthPercentage?: number;
}

interface SystemStats {
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  newUsersThisWeek: number;
  topUsers: any[];
}

export default function DataArchitecturePage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [repairing, setRepairing] = useState(false);
  
  /**
   * 获取健康状态
   */
  const fetchHealth = async (detailed = true) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/v2/health?detailed=${detailed}`);
      
      if (response.ok) {
        const data = await response.json();
        setHealth(data);
      } else {
        throw new Error(`健康检查失败: ${response.status}`);
      }
    } catch (error) {
      console.error('获取健康状态失败:', error);
      toast.error("获取健康状态失败");
    } finally {
      setLoading(false);
    }
  };
  
  /**
   * 获取系统统计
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
      console.warn('获取统计信息失败:', error);
    }
  };
  
  /**
   * 初始化数据架构
   */
  const initializeArchitecture = async () => {
    try {
      setInitializing(true);
      
      const response = await fetch('/api/v2/health', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'initialize' })
      });
      
      if (response.ok) {
        const data = await response.json();
        toast.success("数据架构初始化成功");
        toast.info(`请将 ${data.manifestId} 设置为环境变量 NEXT_PUBLIC_MASTER_INDEX_ID`);
        await fetchHealth();
      } else {
        throw new Error(`初始化失败: ${response.status}`);
      }
    } catch (error) {
      console.error('初始化失败:', error);
      toast.error("数据架构初始化失败");
    } finally {
      setInitializing(false);
    }
  };
  
  /**
   * 修复数据架构
   */
  const repairArchitecture = async () => {
    try {
      setRepairing(true);
      
      const response = await fetch('/api/v2/health', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'repair' })
      });
      
      if (response.ok) {
        toast.success("数据架构修复完成");
        await fetchHealth();
      } else {
        throw new Error(`修复失败: ${response.status}`);
      }
    } catch (error) {
      console.error('修复失败:', error);
      toast.error("数据架构修复失败");
    } finally {
      setRepairing(false);
    }
  };
  
  /**
   * 重置统计数据
   */
  const resetStats = async () => {
    if (!confirm('确定要重置所有统计数据吗？此操作不可撤销。')) {
      return;
    }
    
    try {
      const response = await fetch('/api/v2/health', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'reset' })
      });
      
      if (response.ok) {
        toast.success("统计数据重置完成");
        await fetchHealth();
        await fetchStats();
      } else {
        throw new Error(`重置失败: ${response.status}`);
      }
    } catch (error) {
      console.error('重置失败:', error);
      toast.error("统计数据重置失败");
    }
  };
  
  // 初始化
  useEffect(() => {
    fetchHealth();
    fetchStats();
  }, []);
  
  // 状态图标
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'degraded':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'unhealthy':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <AlertTriangle className="w-5 h-5 text-gray-500" />;
    }
  };
  
  // 状态颜色
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-100 text-green-800';
      case 'degraded':
        return 'bg-yellow-100 text-yellow-800';
      case 'unhealthy':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };
  
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Database className="w-8 h-8" />
            数据架构管理
          </h1>
          <p className="text-gray-600 mt-2">管理和监控 iSwipe 的数据架构状态</p>
        </div>
        
        <div className="flex gap-2">
          <Button 
            onClick={() => fetchHealth()} 
            disabled={loading}
            variant="outline"
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            刷新
          </Button>
        </div>
      </div>
      
      {/* 系统状态概览 */}
      {health && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {getStatusIcon(health.status)}
              系统健康状态
              <Badge className={getStatusColor(health.status)}>
                {health.status === 'healthy' ? '健康' : 
                 health.status === 'degraded' ? '降级' : '不健康'}
              </Badge>
              {health.healthPercentage && (
                <span className="text-sm text-gray-500">
                  ({health.healthPercentage.toFixed(1)}%)
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {health.components && Object.entries(health.components).map(([component, status]) => (
                <div key={component} className="flex items-center gap-2">
                  {status ? 
                    <CheckCircle className="w-4 h-4 text-green-500" /> : 
                    <XCircle className="w-4 h-4 text-red-500" />
                  }
                  <span className="text-sm">
                    {component === 'masterIndex' ? '主索引' :
                     component === 'userDirectory' ? '用户目录' :
                     component === 'activityIndex' ? '活动索引' :
                     component === 'statsIndex' ? '统计索引' : component}
                  </span>
                </div>
              ))}
            </div>
            
            {health.performance && (
              <div className="mt-4 pt-4 border-t">
                <h4 className="font-medium mb-2">性能指标</h4>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">响应时间:</span>
                    <span className="ml-2 font-medium">{health.performance.responseTime}ms</span>
                  </div>
                  <div>
                    <span className="text-gray-500">缓存命中率:</span>
                    <span className="ml-2 font-medium">{health.performance.cacheHitRate}%</span>
                  </div>
                  <div>
                    <span className="text-gray-500">错误率:</span>
                    <span className="ml-2 font-medium">{health.performance.errorRate}%</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
      
      {/* 系统统计 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats && (
          <>
            <Card>
              <CardContent className="p-4 text-center">
                <Users className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-blue-600">{stats.totalUsers}</div>
                <div className="text-sm text-gray-600">总用户数</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4 text-center">
                <Zap className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-green-600">{stats.activeUsers}</div>
                <div className="text-sm text-gray-600">活跃用户</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4 text-center">
                <Activity className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-purple-600">{stats.newUsersToday}</div>
                <div className="text-sm text-gray-600">今日新增</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4 text-center">
                <BarChart3 className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                <div className="text-2xl font-bold text-orange-600">{stats.newUsersThisWeek}</div>
                <div className="text-sm text-gray-600">本周新增</div>
              </CardContent>
            </Card>
          </>
        )}
        
        {health?.metrics && (
          <>
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-pink-600">{health.metrics.totalLikes}</div>
                <div className="text-sm text-gray-600">总点赞数</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold text-red-600">{health.metrics.totalMatches}</div>
                <div className="text-sm text-gray-600">总匹配数</div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
      
      {/* 管理操作 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            系统管理
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              以下操作可能会影响系统运行，请谨慎操作。建议在维护窗口期间执行。
            </AlertDescription>
          </Alert>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button 
              onClick={initializeArchitecture}
              disabled={initializing}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Database className="w-4 h-4" />
              {initializing ? "初始化中..." : "初始化架构"}
            </Button>
            
            <Button 
              onClick={repairArchitecture}
              disabled={repairing}
              variant="outline"
              className="flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${repairing ? 'animate-spin' : ''}`} />
              {repairing ? "修复中..." : "修复架构"}
            </Button>
            
            <Button
              onClick={resetStats}
              variant="outline"
              className="flex items-center gap-2 border-red-500 text-red-500 hover:bg-red-500/10"
            >
              <BarChart3 className="w-4 h-4" />
              重置统计
            </Button>
          </div>
        </CardContent>
      </Card>
      
      {/* 环境变量提示 */}
      <Card>
        <CardHeader>
          <CardTitle>环境配置</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <p><strong>NEXT_PUBLIC_MASTER_INDEX_ID:</strong> {process.env.NEXT_PUBLIC_MASTER_INDEX_ID || "未设置"}</p>
            <p className="text-gray-600">
              如果未设置主索引 ID，请先点击"初始化架构"按钮创建数据架构。
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
