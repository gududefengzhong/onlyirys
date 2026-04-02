require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function cleanDatabase() {
  try {
    console.log('🧹 开始清理数据库...');

    // 1. 删除所有用户图片
    const deletedImages = await prisma.userImage.deleteMany({});
    console.log(`✅ 删除了 ${deletedImages.count} 张用户图片`);

    // 2. 删除所有用户
    const deletedUsers = await prisma.user.deleteMany({});
    console.log(`✅ 删除了 ${deletedUsers.count} 个用户`);

    // 3. 验证清理结果
    const remainingUsers = await prisma.user.count();
    const remainingImages = await prisma.userImage.count();

    console.log('\n📊 清理后统计:');
    console.log(`- 剩余用户: ${remainingUsers}`);
    console.log(`- 剩余图片: ${remainingImages}`);

    if (remainingUsers === 0 && remainingImages === 0) {
      console.log('\n🎉 数据库清理完成！');
    } else {
      console.log('\n⚠️  数据库清理不完整');
    }

  } catch (error) {
    console.error('❌ 清理失败:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  cleanDatabase();
}

module.exports = { cleanDatabase };
