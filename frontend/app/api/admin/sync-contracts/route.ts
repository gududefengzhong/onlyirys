import { NextRequest, NextResponse } from 'next/server';
import { UserService } from '../../../../lib/user-service';
import { ContractStatus } from '../../../../lib/database';

/**
 * 合约同步任务 - 处理用户资料的合约注册
 * 解决数据一致性问题
 */
export async function POST(request: NextRequest) {
  try {
    console.log('[SyncContracts] 开始同步合约状态...');

    // 获取需要处理的用户
    const pendingUsers = await UserService.getUsersForContractRetry();
    
    if (pendingUsers.length === 0) {
      return NextResponse.json({
        success: true,
        message: '没有需要处理的用户',
        processed: 0
      });
    }

    console.log(`[SyncContracts] 找到 ${pendingUsers.length} 个需要处理的用户`);

    let successCount = 0;
    let failureCount = 0;
    const results = [];

    for (const user of pendingUsers) {
      try {
        console.log(`[SyncContracts] 处理用户: ${user.address}`);

        // 更新状态为处理中
        await UserService.updateContractStatus(
          user.address,
          'PROCESSING'
        );

        // 模拟合约调用成功
        const mockTxHash = `0x${Math.random().toString(16).slice(2)}`;

        // 模拟等待确认
        await new Promise(resolve => setTimeout(resolve, 500));

        // 更新为成功状态
        await UserService.updateContractStatus(
          user.address,
          'SUCCESS',
          mockTxHash
        );

        successCount++;
        results.push({
          address: user.address,
          status: 'success',
          txHash: mockTxHash
        });

        console.log(`[SyncContracts] 用户 ${user.address} 处理成功`);

      } catch (error) {
        console.error(`[SyncContracts] 用户 ${user.address} 处理失败:`, error);

        // 更新为重试状态
        await UserService.updateContractStatus(
          user.address,
          'RETRY',
          undefined,
          error instanceof Error ? error.message : '未知错误'
        );

        failureCount++;
        results.push({
          address: user.address,
          status: 'failed',
          error: error instanceof Error ? error.message : '未知错误'
        });
      }
    }

    const stats = await UserService.getSystemStats();

    return NextResponse.json({
      success: true,
      message: `处理完成: ${successCount} 成功, ${failureCount} 失败`,
      processed: pendingUsers.length,
      successCount,
      failureCount,
      results,
      systemStats: stats
    });

  } catch (error) {
    console.error('[SyncContracts] 同步任务失败:', error);
    
    return NextResponse.json({
      success: false,
      error: '同步任务失败',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}

/**
 * 获取同步状态
 */
export async function GET() {
  try {
    const stats = await UserService.getSystemStats();
    const pendingUsers = await UserService.getUsersForContractRetry();

    return NextResponse.json({
      success: true,
      systemStats: stats,
      pendingCount: pendingUsers.length,
      pendingUsers: pendingUsers.map(user => ({
        address: user.address,
        displayName: user.displayName,
        contractStatus: user.contractStatus,
        lastContractTry: user.lastContractTry,
        contractRetryCount: user.contractRetryCount,
        contractError: user.contractError
      }))
    });

  } catch (error) {
    console.error('[SyncContracts] 获取状态失败:', error);
    
    return NextResponse.json({
      success: false,
      error: '获取状态失败',
      details: error instanceof Error ? error.message : '未知错误'
    }, { status: 500 });
  }
}
