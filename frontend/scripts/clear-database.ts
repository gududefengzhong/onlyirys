#!/usr/bin/env tsx

/**
 * 清空数据库脚本
 * 用于清除所有区块链事件缓存数据
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function clearDatabase() {
  console.log('🗑️  清空数据库...');
  console.log('');

  try {
    // 删除所有 UserImage
    const deletedImages = await prisma.userImage.deleteMany({});
    console.log(`✓ 删除了 ${deletedImages.count} 个 UserImage 记录`);

    // 删除所有 User
    const deletedUsers = await prisma.user.deleteMany({});
    console.log(`✓ 删除了 ${deletedUsers.count} 个 User 记录`);

    // 删除所有 LikeEvent
    const deletedLikes = await prisma.likeEvent.deleteMany({});
    console.log(`✓ 删除了 ${deletedLikes.count} 个 LikeEvent 记录`);

    // 删除所有 MatchEvent
    const deletedMatches = await prisma.matchEvent.deleteMany({});
    console.log(`✓ 删除了 ${deletedMatches.count} 个 MatchEvent 记录`);

    // 删除所有 ScanProgress
    const deletedProgress = await prisma.scanProgress.deleteMany({});
    console.log(`✓ 删除了 ${deletedProgress.count} 个 ScanProgress 记录`);

    console.log('');
    console.log('✅ 数据库已清空！');
  } catch (error) {
    console.error('❌ 清空数据库失败:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

clearDatabase();

