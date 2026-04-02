/**
 * 重置区块扫描进度
 *
 * 这个脚本会删除 scan_progress 表中的所有记录
 * 下次同步时会从环境变量配置的起始区块开始扫描
 */

// 加载环境变量
require('dotenv').config({ path: '.env.local' });

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function resetScanProgress() {
  try {
    console.log('🔄 开始重置扫描进度...\n');

    // 显示当前进度
    const currentProgress = await prisma.scanProgress.findMany();
    
    if (currentProgress.length === 0) {
      console.log('✅ 扫描进度表为空，无需重置');
      return;
    }

    console.log('📊 当前扫描进度:');
    currentProgress.forEach(p => {
      console.log(`  - ${p.eventType}: 区块 ${p.lastBlock}`);
    });
    console.log('');

    // 删除所有扫描进度记录
    const result = await prisma.scanProgress.deleteMany({});
    
    console.log(`✅ 已删除 ${result.count} 条扫描进度记录\n`);
    
    console.log('📝 下次同步时将从以下区块开始:');
    console.log(`  - ProfileUpdated: ${process.env.IRYS_PROFILE_FROM_BLOCK || '当前区块'}`);
    console.log(`  - LikePaid: ${process.env.IRYS_LIKE_FROM_BLOCK || '当前区块'}`);
    console.log(`  - Matched: ${process.env.IRYS_MATCH_FROM_BLOCK || '当前区块'}`);
    console.log('');
    
    console.log('✅ 重置完成！');

  } catch (error) {
    console.error('❌ 重置失败:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

resetScanProgress();

